import RPi.GPIO as GPIO
import time

GPIO.setmode(GPIO.BCM)
GPIO.setwarnings(False)

# Relay GPIO pins
# Index 0-3 (Relays 1-4) | Index 4-7 (Relays 5-8)
relays = [5, 6, 13, 19, 26, 16, 20, 21]

# Setup all relays as OUTPUT and turn OFF (HIGH is OFF for active-low relays)
for pin in relays:
    GPIO.setup(pin, GPIO.OUT)
    GPIO.output(pin, GPIO.HIGH)

print("--- FloraGuard Relay Logic Test ---")
print("Conditions:")
print("1. Above 35: Relays 1-4 ON (Exhaust)")
print("2. Below 25: Relays 5-8 ON (Water)")
print("3. Between 25-35: All OFF")

try:
    while True:
        user_input = input("\nEnter simulated temperature (or 'q' to quit): ")
        
        if user_input.lower() == 'q':
            break
            
        try:
            temp = int(user_input)
        except ValueError:
            print("Please enter a valid number.")
            continue

        # LOGIC TEST
        if temp > 35:
            print(f"High Temp ({temp}C)! Turning ON Exhaust (Relays 1-4)")
            # Turn 1-4 ON
            for pin in relays[0:4]: GPIO.output(pin, GPIO.LOW)
            # Turn 5-8 OFF
            for pin in relays[4:8]: GPIO.output(pin, GPIO.HIGH)

        elif temp < 25:
            print(f"Low Temp ({temp}C)! Turning ON Water (Relays 5-8)")
            # Turn 1-4 OFF
            for pin in relays[0:4]: GPIO.output(pin, GPIO.HIGH)
            # Turn 5-8 ON
            for pin in relays[4:8]: GPIO.output(pin, GPIO.LOW)

        else:
            print(f"Normal Temp ({temp}C). Turning ALL Relays OFF.")
            for pin in relays:
                GPIO.output(pin, GPIO.HIGH)

except KeyboardInterrupt:
    print("\nManual stop detected.")
finally:
    print("Cleaning up GPIO...")
    GPIO.cleanup()
    print("Done.")