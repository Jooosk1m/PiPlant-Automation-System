import os
import cv2
import threading
import base64
import time
import smbus
import board
import adafruit_dht
import RPi.GPIO as GPIO
from flask import Flask, jsonify, Response, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='dist', static_url_path='')
CORS(app)

# ==================================================
# GPIO & RELAY CONFIG
# ==================================================
GPIO.setmode(GPIO.BCM)
GPIO.setwarnings(False)

# Relays 1-4: Exhaust Fans | Relays 5-8: Water/Heating
relays = [5, 6, 13, 19, 26, 16, 20, 21]

for pin in relays:
    GPIO.setup(pin, GPIO.OUT)
    GPIO.output(pin, GPIO.HIGH)  # Active LOW: HIGH is OFF

# ==================================================
# GLOBAL DATA STORAGE
# ==================================================
sensor_data = {"temp": 0.0, "hum": 0.0}
latest_frame = None
camera_lock = threading.Lock()

# ==================================================
# I2C LCD CONFIG & FUNCTIONS
# ==================================================
I2C_ADDR, LCD_WIDTH = 0x27, 16
LCD_CHR, LCD_CMD = 1, 0
LCD_LINE_1, LCD_LINE_2 = 0x80, 0xC0
LCD_BACKLIGHT = 0x08
bus = smbus.SMBus(1)

def lcd_write_byte(bits, mode):
    try:
        high = mode | (bits & 0xF0) | LCD_BACKLIGHT
        low = mode | ((bits << 4) & 0xF0) | LCD_BACKLIGHT
        bus.write_byte(I2C_ADDR, high)
        lcd_toggle_enable(high)
        bus.write_byte(I2C_ADDR, low)
        lcd_toggle_enable(low)
    except: pass

def lcd_toggle_enable(bits):
    time.sleep(0.0005)
    bus.write_byte(I2C_ADDR, (bits | 0b00000100))
    time.sleep(0.0005)
    bus.write_byte(I2C_ADDR, (bits & ~0b00000100))
    time.sleep(0.0005)

def lcd_init():
    for val in [0x33, 0x32, 0x06, 0x0C, 0x28, 0x01]:
        lcd_write_byte(val, LCD_CMD)
    time.sleep(0.05)

def lcd_string(message, line):
    message = message.ljust(LCD_WIDTH, " ")
    lcd_write_byte(line, LCD_CMD)
    for char in message:
        lcd_write_byte(ord(char), LCD_CHR)

# ==================================================
# SENSOR & RELAY AUTOMATION THREAD
# ==================================================
def sensor_worker():
    global sensor_data
    dht_device = adafruit_dht.DHT22(board.D4, use_pulseio=False)
    lcd_init()
    
    while True:
        try:
            t = dht_device.temperature
            h = dht_device.humidity
            if t is not None and h is not None:
                sensor_data["temp"] = round(t, 1)
                sensor_data["hum"] = round(h, 1)
                
                # Update LCD Display
                lcd_string(f"T:{sensor_data['temp']}C H:{sensor_data['hum']}%", LCD_LINE_1)
                
                # --- AUTOMATION LOGIC ---
                if sensor_data["temp"] > 30:
                    lcd_string("FAN: ON HEAT:OFF", LCD_LINE_2)
                    for pin in relays[0:4]: GPIO.output(pin, GPIO.LOW)
                    for pin in relays[4:8]: GPIO.output(pin, GPIO.HIGH) 
                
                elif sensor_data["temp"] < 25:
                    lcd_string("FAN: OFF HEAT: ON", LCD_LINE_2)
                    for pin in relays[0:4]: GPIO.output(pin, GPIO.HIGH) 
                    for pin in relays[4:8]: GPIO.output(pin, GPIO.LOW)  
                
                else:
                    lcd_string("SYSTEM: STABLE", LCD_LINE_2)
                    for pin in relays: GPIO.output(pin, GPIO.HIGH)      # ALL OFF
                    
        except RuntimeError: pass 
        except Exception as e: print(f"Sensor error: {e}")
        time.sleep(3.0)

# ==================================================
# CAMERA & FLASK ROUTES
# ==================================================
camera = cv2.VideoCapture(0, cv2.CAP_V4L2)
camera.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
camera.set(cv2.CAP_PROP_BUFFERSIZE, 1)

def generate_frames():
    global latest_frame
    frame_count = 0
    while True:
        success, frame = camera.read()
        if not success: continue
        
        frame_count += 1
        # CV processing (Plant tracking)
        if frame_count % 3 == 0:
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            mask = cv2.inRange(hsv, (35, 40, 40), (85, 255, 255))
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            for cnt in contours:
                if cv2.contourArea(cnt) > 1500:
                    x, y, w, h = cv2.boundingRect(cnt)
                    cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
            
            with camera_lock:
                latest_frame = frame.copy()

        ret, buffer = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
        if not ret: continue
        yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
        time.sleep(0.01)

# Combined Sensor API
@app.route("/api/sensors")
def get_sensors():
    return jsonify({
        "temp": sensor_data["temp"],
        "hum": sensor_data["hum"]
    })

@app.route("/api/video_feed")
def video_feed():
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route("/api/capture", methods=["POST"])
def capture():
    global latest_frame
    if latest_frame is None: return jsonify({"error": "Camera not ready"}), 500
    with camera_lock:
        ret, buffer = cv2.imencode('.jpg', latest_frame)
    if not ret: return jsonify({"error": "Failed to encode"}), 500
    jpg_as_text = base64.b64encode(buffer).decode('utf-8')
    return jsonify({"image": jpg_as_text})

@app.route("/api/test")
def test_api():
    return jsonify({"status": "active", "temp": sensor_data["temp"]})

# FRONTEND SERVING
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    # Fixed file check for Vite assets
    full_path = os.path.join(app.static_folder, path)
    if path != "" and os.path.exists(full_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

if __name__ == "__main__":
    t = threading.Thread(target=sensor_worker, daemon=True)
    t.start()
    try:
        # Running on 0.0.0.0 so external devices can connect
        app.run(host="0.0.0.0", port=5000, threaded=True)
    finally:
        GPIO.cleanup()
