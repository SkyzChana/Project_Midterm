
from flask import Flask, jsonify, request, url_for
from flask_cors import CORS  # ⭐ MUST HAVE: Import CORS
import os
from ultralytics import YOLO
from werkzeug.utils import secure_filename
import tempfile # สำหรับจัดการไฟล์ชั่วคราวเพื่อให้กระบวนการเร็วขึ้น

app = Flask(__name__)
# CORS: อนุญาตให้ Frontend (Next.js) เรียกใช้ได้
CORS(app) 

# Configuration
UPLOAD_FOLDER = os.path.join('static', 'uploads')
RES_FOLDER = os.path.join('static', 'results')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RES_FOLDER'] = RES_FOLDER

# สร้างโฟลเดอร์ถ้ายังไม่มี
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['RES_FOLDER'], exist_ok=True)

# โหลดโมเดลไว้ก่อนเริ่ม Flask เพื่อไม่ให้โหลดซ้ำทุก Request
try:
    MODEL = YOLO("D:/Project/Model/best.pt")
    print("YOLO Model loaded successfully.")
except Exception as e:
    print(f"Error loading YOLO model: {e}")
    MODEL = None

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# เปลี่ยนจาก /upload เป็น /api/detect เพื่อความเป็น API
@app.route('/api/detect', methods=['POST'])
def detect_image():
    
    # 1. ตรวจสอบการรับไฟล์
    if 'file' not in request.files:
        return jsonify({
            "status": "error", 
            "message": "Missing file part in the request"
        }), 400
    
    file = request.files['file']
    
    if file.filename == '' or not allowed_file(file.filename):
        return jsonify({
            "status": "error", 
            "message": "Invalid file or no file selected"
        }), 400

    if MODEL is None:
        return jsonify({
            "status": "error", 
            "message": "Model is not loaded. Check server logs."
        }), 503 # Service Unavailable
    
    try:
        filename = secure_filename(file.filename)
        
        # 2. บันทึกไฟล์ต้นฉบับลงในโฟลเดอร์ชั่วคราวหรือโฟลเดอร์อัปโหลด
        # เราจะบันทึกลงใน uploads ก่อน
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        # 3. ตรวจจับและประมวลผล
        results = MODEL(filepath)
        
        class_output = "No object detected"
        best_conf = 0.0

        if len(results[0].boxes.conf) > 0:
            best_box_index = results[0].boxes.conf.argmax()
            
            # ดึงข้อมูลจากกล่องที่มี Confidence สูงสุด
            class_idx = int(results[0].boxes.cls[best_box_index])
            class_output = MODEL.names[class_idx]
            best_conf = results[0].boxes.conf[best_box_index].item()
            
            # กรองให้เหลือเฉพาะ Bounding Box ที่มีความมั่นใจสูงสุด
            results[0].boxes = results[0].boxes[best_box_index]

        # 4. บันทึกรูปภาพผลลัพธ์
        output_filename = f"res_{filename}" # ตั้งชื่อไฟล์ผลลัพธ์
        result_img_path = os.path.join(app.config['RES_FOLDER'], output_filename)
        
        results[0].save(result_img_path)
        
        # 5. สร้าง URL ที่ Next.js สามารถดึงรูปภาพได้
        # ใช้ url_for เพื่อสร้าง URL แบบ Relative (เช่น /static/results/res_file.jpg)
        # แล้วใช้ request.host_url เพื่อสร้าง Absolute URL (เช่น http://localhost:5000/static/results/res_file.jpg)

        # ต้องระบุ static_url_path ใน app.config
        processed_url = url_for('static', filename=f'results/{output_filename}', _external=True)

        # 6. ส่ง JSON Response กลับ
        return jsonify({
            "status": "success",
            "message": "Detection completed",
            "detection_results": {
                "class": class_output,
                "confidence": round(best_conf, 4),
                "processed_image_url": processed_url
            }
        }), 200

    except Exception as e:
        # การจัดการความผิดพลาดทั่วไป
        print(f"An error occurred: {e}")
        return jsonify({
            "status": "error", 
            "message": f"Server processing error: {str(e)}"
        }), 500

# Endpoint หลัก (อาจจะไม่จำเป็นต้องใช้ แต่เก็บไว้เป็น Status Check)
@app.route('/', methods=['GET'])
def home():
    return jsonify({"service": "YOLO Detection API", "status": "Running"})

if __name__ == '__main__':
    # รันบนพอร์ต 5000 ในฐานะ API Server
    app.run(host='0.0.0.0', port=5000, debug=True)