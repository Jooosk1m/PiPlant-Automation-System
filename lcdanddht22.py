#!/usr/bin/env python3
import time
import smbus
import board
import adafruit_dht

# ==================================================
# I2C LCD CONFIG
# ==================================================
I2C_ADDR = 0x27        # Change to 0x3F if needed
LCD_WIDTH = 16

LCD_CHR = 1
LCD_CMD = 0

LCD_LINE_1 = 0x80
LCD_LINE_2 = 0xC0

E_PULSE = 0.0005
E_DELAY = 0.0005

LCD_BACKLIGHT = 0x08
bus = smbus.SMBus(1)

# ==================================================
# LCD LOW LEVEL
# ==================================================
def lcd_write_byte(bits, mode):
    high = mode | (bits & 0xF0) | LCD_BACKLIGHT
    low = mode | ((bits << 4) & 0xF0) | LCD_BACKLIGHT

    bus.write_byte(I2C_ADDR, high)
    lcd_toggle_enable(high)

    bus.write_byte(I2C_ADDR, low)
    lcd_toggle_enable(low)

def lcd_toggle_enable(bits):
    time.sleep(E_DELAY)
    bus.write_byte(I2C_ADDR, (bits | 0b00000100))
    time.sleep(E_PULSE)
    bus.write_byte(I2C_ADDR, (bits & ~0b00000100))
    time.sleep(E_DELAY)

# ==================================================
# LCD HIGH LEVEL
# ==================================================
def lcd_init():
    time.sleep(0.05)
    lcd_write_byte(0x33, LCD_CMD)
    lcd_write_byte(0x32, LCD_CMD)
    lcd_write_byte(0x06, LCD_CMD)
    lcd_write_byte(0x0C, LCD_CMD)
    lcd_write_byte(0x28, LCD_CMD)
    lcd_write_byte(0x01, LCD_CMD)
    time.sleep(0.05)

def lcd_string(message, line):
    message = message.ljust(LCD_WIDTH, " ")
    lcd_write_byte(line, LCD_CMD)
    for char in message:
        lcd_write_byte(ord(char), LCD_CHR)

def lcd_clear():
    lcd_write_byte(0x01, LCD_CMD)
    time.sleep(0.05)

# ==================================================
# DHT22 SENSOR CLASS
# ==================================================
class DHT22Sensor:
    def __init__(self, pin=board.D4, use_pulseio=False):
        self.dht = adafruit_dht.DHT22(pin, use_pulseio=use_pulseio)
        time.sleep(2)

    def read(self, retries=3):
        for _ in range(retries):
            try:
                temp = self.dht.temperature
                hum = self.dht.humidity
                if temp is not None and hum is not None:
                    return round(temp, 1), round(hum, 1)
            except RuntimeError:
                time.sleep(1)
        return None, None

    def close(self):
        self.dht.exit()

# ==================================================
# MAIN PROGRAM
# ==================================================
if __name__ == "__main__":
    print("Starting DHT22 + LCD system...")

    lcd_init()
    lcd_string("DHT22 SYSTEM", LCD_LINE_1)
    lcd_string("Initializing", LCD_LINE_2)
    time.sleep(2)
    lcd_clear()

    sensor = DHT22Sensor()

    try:
        while True:
            temp, hum = sensor.read()

            if temp is not None:
                lcd_string(f"Temp: {temp:.1f} C", LCD_LINE_1)
                lcd_string(f"Hum : {hum:.1f} %", LCD_LINE_2)

                print(f"Temp: {temp} C | Humidity: {hum} %")
            else:
                lcd_string("Sensor Error", LCD_LINE_1)
                lcd_string("Retrying...", LCD_LINE_2)
                print("DHT22 read failed")

            # IMPORTANT: DHT22 needs delay
            time.sleep(2)

    except KeyboardInterrupt:
        print("\nExiting...")
    finally:
        lcd_clear()
        sensor.close()
