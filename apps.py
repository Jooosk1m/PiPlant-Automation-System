#!/usr/bin/env python3
import cv2
import time
import json
import random
import threading
import socket
from flask import Flask, render_template, Response, jsonify, request
import google.generativeai as genai
from PIL import Image

# Import your DHT22 module
try:
    from dht22_module import DHT22Sensor, quick_read
except ImportError:
    print("Warning: DHT22 module not found, using mock data")
    # Mock DHT22 class for testing
    class DHT22Sensor:
        def read(self):
            return {
                'temperature_c': random.uniform(20.0, 30.0),
                'humidity': random.uniform(40.0, 80.0)
            }
        def close(self):
            pass
    quick_read = None

# Import the working LCD module
from lcd_module import create_lcd_with_manager, test_lcd

# ===============================
# CONFIGURATION
# ===============================
API_KEY = "AIzaSyBF98-1IuY1CUUZCfxOiTD3MKQO9ZhJZeE"
genai.configure(api_key=API_KEY)

ANALYSIS_MODEL = 'gemini-2.5-flash'
CHAT_MODEL = 'gemini-2.5-flash-lite'

# LCD Configuration - Change address if needed
LCD_I2C_ADDRESS = 0x27  # Change to 0x3F if that's what works
LCD_WIDTH = 16
LCD_LINES = 2

# ===============================
# INITIALIZATION
# ===============================
app = Flask(__name__)

# Initialize DHT22 sensor
print("Initializing DHT22 sensor...")
dht_sensor = DHT22Sensor()

# Test and initialize LCD
print("Testing LCD...")
lcd_address = test_lcd()
if lcd_address:
    LCD_I2C_ADDRESS = lcd_address

print(f"Initializing LCD at address 0x{LCD_I2C_ADDRESS:02X}...")
lcd, lcd_manager = create_lcd_with_manager(
    i2c_address=LCD_I2C_ADDRESS,
    lcd_width=LCD_WIDTH,
    lcd_lines=LCD_LINES,
    enable_cycling=True
)

current_plant_status = {
    "health_score": 85,
    "status": "Healthy",
    "survival_with": 90,
    "survival_without": 60,
    "last_analysis": time.time() * 1000
}

# Initialize camera
print("Initializing camera...")
cap = cv2.VideoCapture("/dev/video0")
if not cap.isOpened():
    print("Warning: Camera not found, using mock camera")
    cap = None
camera_lock = threading.Lock()

# ===============================
# UTILITY FUNCTIONS
# ===============================
def get_local_ip():
    """Get local IP address"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

def update_lcd_data():
    """Update LCD manager with current data"""
    if lcd_manager:
        # Get sensor data
        sensor_data = dht_sensor.read()
        if sensor_data:
            lcd_manager.update_sensor_data(
                sensor_data['temperature_c'],
                sensor_data['humidity']
            )
        
        # Update plant status
        lcd_manager.update_plant_data(
            current_plant_status["health_score"],
            current_plant_status["status"]
        )
        
        # Update IP address
        local_ip = get_local_ip()
        lcd_manager.update_ip_address(local_ip)
        
        print(f"LCD data updated. IP: {local_ip}")

# Initial LCD data update
update_lcd_data()

# ===============================
# FLASK ROUTES
# ===============================
def gen_frames():
    """Generate camera frames"""
    if cap is None:
        # Generate a test pattern if no camera
        while True:
            import numpy as np
            frame = np.zeros((480, 640, 3), dtype=np.uint8)
            cv2.putText(frame, "No Camera", (200, 240), 
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
            ret, buffer = cv2.imencode('.jpg', frame)
            frame_bytes = buffer.tobytes()
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            time.sleep(0.1)
    
    while True:
        with camera_lock:
            success, frame = cap.read()
        if not success:
            break
        else:
            ret, buffer = cv2.imencode('.jpg', frame)
            frame_bytes = buffer.tobytes()
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/video')
def video():
    return Response(gen_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/sensors')
def sensors():
    """Get sensor data"""
    sensor_data = dht_sensor.read()
    
    if sensor_data:
        temp = sensor_data['temperature_c']
        humidity = sensor_data['humidity']
        
        # Update LCD
        if lcd and lcd.is_ready:
            lcd.display_dht22_data(temp, humidity)
            # Update manager cache
            if lcd_manager:
                lcd_manager.update_sensor_data(temp, humidity)
    else:
        # Fallback data
        temp = random.uniform(20.0, 30.0)
        humidity = random.uniform(40.0, 80.0)
    
    return jsonify({
        "temp": round(temp, 1),
        "humidity": round(humidity, 1),
        "health_score": current_plant_status["health_score"],
        "last_analysis": current_plant_status["last_analysis"]
    })

@app.route('/analyze_plant')
def analyze_plant():
    """Analyze plant health from camera"""
    global current_plant_status
    
    if cap is None:
        return jsonify({
            "success": False,
            "message": "Camera not available"
        })
    
    with camera_lock:
        success, frame = cap.read()
    if not success:
        return jsonify({"success": False, "message": "Camera error"})

    img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    pil_image = Image.fromarray(img_rgb)
    
    model = genai.GenerativeModel(model_name=ANALYSIS_MODEL)
    
    prompt = """
    Analyze this plant photo. Return ONLY a JSON string:
    {
      "score": <current health 0-100>,
      "message": "<brief diagnosis>",
      "survival_with": <predicted survival % if treated>,
      "survival_without": <predicted survival % if ignored>
    }
    """
    
    try:
        response = model.generate_content([prompt, pil_image])
        
        # Clean JSON response
        response_text = response.text.strip()
        for marker in ['```json', '```', 'JSON', 'json']:
            response_text = response_text.replace(marker, '')
        
        data = json.loads(response_text)
        
        # Update plant status
        current_plant_status.update({
            "health_score": data["score"],
            "status": data["message"],
            "survival_with": data["survival_with"],
            "survival_without": data["survival_without"],
            "last_analysis": time.time() * 1000
        })
        
        # Update LCD
        if lcd and lcd.is_ready:
            lcd.display_plant_status(
                current_plant_status["health_score"],
                current_plant_status["status"]
            )
            # Update manager cache
            if lcd_manager:
                lcd_manager.update_plant_data(
                    current_plant_status["health_score"],
                    current_plant_status["status"]
                )
        
        return jsonify({
            "success": True,
            "data": current_plant_status
        })
        
    except Exception as e:
        print(f"Analysis error: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        })

@app.route('/get_plant_data')
def get_plant_data():
    """Get current plant status"""
    return jsonify(current_plant_status)

@app.route('/ask_ai', methods=['POST'])
def ask_ai():
    """Chat with AI about plants"""
    try:
        data = request.get_json()
        user_message = data.get('message')
        
        if not user_message:
            return jsonify({"response": "Please provide a message"})
        
        chat_model = genai.GenerativeModel(
            model_name=CHAT_MODEL,
            system_instruction="You are a PlantHealth Assistant. Be concise (under 2 sentences). Only answer gardening questions."
        )
        
        response = chat_model.generate_content(user_message)
        ai_response = response.text.strip()
        
        # Display brief message on LCD
        if lcd and lcd.is_ready:
            lcd.display_message("AI Response:", ai_response[:16])
            time.sleep(3)
            # Return to cycling
            update_lcd_data()
        
        return jsonify({"response": ai_response})
    
    except Exception as e:
        print(f"Chat error: {e}")
        return jsonify({
            "response": "AI service error. Please try again.",
            "error": str(e)
        }), 500

@app.route('/lcd_control', methods=['POST'])
def lcd_control():
    """Control LCD display"""
    if not lcd or not lcd.is_ready:
        return jsonify({
            "success": False,
            "message": "LCD not available"
        })
    
    try:
        data = request.get_json()
        action = data.get('action')
        
        if action == 'clear':
            lcd.clear()
        elif action == 'backlight_on':
            lcd.set_backlight(True)
        elif action == 'backlight_off':
            lcd.set_backlight(False)
        elif action == 'message':
            line1 = data.get('line1', '')
            line2 = data.get('line2', '')
            lcd.display_message(line1, line2)
        elif action == 'show_sensors':
            sensor_data = dht_sensor.read()
            if sensor_data:
                lcd.display_dht22_data(
                    sensor_data['temperature_c'],
                    sensor_data['humidity']
                )
        elif action == 'show_plant':
            lcd.display_plant_status(
                current_plant_status["health_score"],
                current_plant_status["status"]
            )
        elif action == 'show_ip':
            lcd.display_ip_address(get_local_ip())
        elif action == 'stop_cycling':
            if lcd_manager:
                lcd_manager.stop()
        elif action == 'start_cycling':
            if lcd_manager:
                lcd_manager.start()
        
        return jsonify({
            "success": True,
            "lcd_ready": lcd.is_ready,
            "address": f"0x{LCD_I2C_ADDRESS:02X}"
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        })

@app.route('/lcd_status')
def lcd_status():
    """Get LCD status"""
    return jsonify({
        "available": lcd.is_ready if lcd else False,
        "address": f"0x{LCD_I2C_ADDRESS:02X}",
        "manager_active": lcd_manager.running if lcd_manager else False,
        "width": LCD_WIDTH,
        "lines": LCD_LINES
    })

@app.route('/system_status')
def system_status():
    """Get overall system status"""
    sensor_data = dht_sensor.read()
    
    return jsonify({
        "sensors": {
            "dht22": bool(sensor_data),
            "camera": cap.isOpened() if cap else False
        },
        "lcd": {
            "connected": lcd.is_ready if lcd else False,
            "address": f"0x{LCD_I2C_ADDRESS:02X}"
        },
        "plant": current_plant_status,
        "server": {
            "ip": get_local_ip(),
            "port": 5000,
            "uptime": time.time()
        }
    })

# ===============================
# CLEANUP AND MAIN
# ===============================
def cleanup():
    """Clean up resources on shutdown"""
    print("\nShutting down...")
    
    # Stop LCD manager
    if lcd_manager:
        lcd_manager.stop()
    
    # Close LCD
    if lcd and lcd.is_ready:
        lcd.display_message("Shutting down", "Goodbye!")
        time.sleep(1)
        lcd.close()
    
    # Close DHT22
    if 'dht_sensor' in locals():
        dht_sensor.close()
    
    # Release camera
    if cap:
        cap.release()
    
    print("Cleanup complete")

@app.before_request
def before_request():
    """Update LCD data before each request"""
    update_lcd_data()

if __name__ == '__main__':
    try:
        # Display startup message
        if lcd and lcd.is_ready:
            local_ip = get_local_ip()
            lcd.display_message("Plant Monitor", f"IP: {local_ip}")
            time.sleep(3)
        
        print(f"\n{'='*50}")
        print("Plant Health Monitoring System")
        print(f"{'='*50}")
        print(f"LCD: {'Connected' if lcd and lcd.is_ready else 'Not connected'}")
        print(f"DHT22: Ready")
        print(f"Camera: {'Ready' if cap and cap.isOpened() else 'Not found'}")
        print(f"Web Interface: http://{get_local_ip()}:5000")
        print(f"{'='*50}\n")
        
        # Start Flask server
        app.run(
            host='0.0.0.0',
            port=5000,
            debug=True,
            use_reloader=False,
            threaded=True
        )
        
    except KeyboardInterrupt:
        print("\nShutdown requested by user")
    except Exception as e:
        print(f"Fatal error: {e}")
    finally:
        cleanup()