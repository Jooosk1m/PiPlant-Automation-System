<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# PiPlant-Automation-System 🌿
**An Integrated IoT and Computer Vision Solution for Smart Agriculture**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Raspberry%20Pi%204-red.svg)

PiPlant is an automated greenhouse management system built on a **Raspberry Pi 4 Model B**. It combines real-time environmental sensing with Computer Vision to monitor plant health and automate climate control through an 8-channel relay system.

## 🚀 Key Features
- **Computer Vision Pipeline:** Real-time plant detection and tracking using OpenCV.
- **Automated Climate Control:** 8-channel relay logic triggers exhaust fans (>35°C) and irrigation/heating (<25°C).
- **Dual-Interface Feedback:** Live monitoring via a React web dashboard and a physical 16x2 I2C LCD.
- **IoT Architecture:** Flask-based REST API serving real-time sensor data and MJPG video streams.

## 🛠️ Hardware Setup
### Components
* **Controller:** Raspberry Pi 4 Model B (4GB/8GB recommended)
* **Camera:** Raspberry Pi Camera Module or USB Webcam
* **Sensors:** DHT22 (Temperature & Humidity)
* **Display:** 16x2 LCD with I2C Backpack (Address: 0x27)
* **Actuators:** 8-Channel Relay Module (Active Low)

### Wiring Diagram (GPIO BCM)
| Component | Pin | Function |
| :--- | :--- | :--- |
| **DHT22** | GPIO 4 | Data Input |
| **I2C LCD** | GPIO 2/3 | SDA/SCL |
| **Relays 1-4** | GPIO 5, 6, 13, 19 | Exhaust Fans |
| **Relays 5-8** | GPIO 26, 16, 20, 21 | Irrigation/Heating |



## 💻 Software Stack
- **Backend:** Python 3.11, Flask, OpenCV, RPi.GPIO
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Communication:** Axios (polling), MJPG streaming

## ⚙️ Installation & Setup
1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Jooosk1m/PiPlant-Automation-System.git](https://github.com/Jooosk1m/PiPlant-Automation-System.git)
   cd PiPlant-Automation-System

cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py

cd ../frontend
npm install
npm run build
