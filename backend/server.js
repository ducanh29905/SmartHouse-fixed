
const express = require("express");
const mqtt = require("mqtt");
const cors = require("cors");

const app = express();
const PORT = 3000;

// ================= MIDDLEWARE =================

app.use(cors());
app.use(express.json());

// ================= MQTT CONFIG =================

const MQTT_URL = "mqtt://10.248.146.119:1884";

const MQTT_USER = "anh";
const MQTT_PASSWORD = "29092005";

const TOPIC_SENSOR = "data_sensor";
const TOPIC_CONTROL = "device_control";
const TOPIC_RESPONSE = "device_response";

// ================= SENSOR DATA =================

// Lưu lịch sử dữ liệu cảm biến trong RAM
let sensorHistory = [];
let sensorId = 0;

const MAX_HISTORY = 200;

// Dữ liệu mới nhất
let latestSensorData = null;

// ================= MQTT CONNECT =================

const client = mqtt.connect(MQTT_URL, {
    username: MQTT_USER,
    password: MQTT_PASSWORD
});

client.on("connect", function () {
    console.log("MQTT connected");

    // Nhận dữ liệu cảm biến
    client.subscribe(TOPIC_SENSOR);

    // Nhận phản hồi điều khiển LED
    client.subscribe(TOPIC_RESPONSE);

    console.log("Subscribed:", TOPIC_SENSOR);
    console.log("Subscribed:", TOPIC_RESPONSE);
});

client.on("error", function (error) {
    console.log("MQTT error:", error.message);
});

client.on("reconnect", function () {
    console.log("MQTT reconnecting...");
});

// ================= MQTT MESSAGE =================

client.on("message", function (topic, message) {

    const msg = message.toString();

    console.log("MQTT received:", topic, msg);

    // ----- SENSOR DATA -----

    if (topic === TOPIC_SENSOR) {

        const tempMatch = msg.match(/Temp:([^,]+)/);
        const humMatch = msg.match(/Humidity:([^,]+)/);
        const lightMatch = msg.match(/Light:([^,]+)/);

        if (!tempMatch || !humMatch || !lightMatch) {
            console.log("Invalid sensor data:", msg);
            return;
        }

        const temperature = Number(tempMatch[1]);
        const humidity = Number(humMatch[1]);
        const light = Number(lightMatch[1]);

        if (
            isNaN(temperature) ||
            isNaN(humidity) ||
            isNaN(light)
        ) {
            console.log("Sensor data is not numeric");
            return;
        }

        sensorId++;

        const record = {
            id: sensorId,
            temperature: temperature,
            humidity: humidity,
            lux: light,
            time: new Date().toLocaleString("sv-SE")
        };

        // Lưu dữ liệu mới nhất
        latestSensorData = record;

        // Thêm vào lịch sử
        sensorHistory.push(record);

        // Giới hạn lịch sử
        if (sensorHistory.length > MAX_HISTORY) {
            sensorHistory.shift();
        }

        console.log("Sensor data saved:", record);
    }

    // ----- DEVICE RESPONSE -----

    if (topic === TOPIC_RESPONSE) {
        console.log("Device response:", msg);
    }
});

// ================= HOME API =================

app.get("/", function (req, res) {
    res.send("Smart House Node.js API is running");
});

// ================= MQTT STATUS =================

app.get("/api/mqtt/status", function (req, res) {
    res.json({
        success: true,
        mqtt_connected: client.connected
    });
});

// ================= LATEST SENSOR =================

app.get("/api/sensors/latest", function (req, res) {
    res.json({
        success: true,
        data: latestSensorData
    });
});

// ================= SENSOR API =================

// Frontend lấy danh sách dữ liệu cảm biến
app.get("/api/sensors", function (req, res) {

    res.json({
        success: true,
        data: sensorHistory.slice().reverse()
    });
});

// API dữ liệu biểu đồ
app.get("/api/sensors/chart", function (req, res) {

    const limit = Number(req.query.limit) || 50;

    const data = sensorHistory
        .slice(-limit)
        .reverse();

    res.json({
        success: true,
        data: data
    });
});

// ================= LED CONTROL =================

function controlLED(command, res) {

    if (!client.connected) {
        return res.status(503).json({
            success: false,
            message: "MQTT is not connected"
        });
    }

    client.publish(
        TOPIC_CONTROL,
        command,
        { qos: 1 },
        function (error) {

            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "MQTT command failed"
                });
            }

            console.log("Command sent:", command);

            res.json({
                success: true,
                command: command,
                topic: TOPIC_CONTROL,
                message: "Command sent successfully"
            });
        }
    );
}

// ================= LED 1 =================

app.post("/api/led/1/on", function (req, res) {
    controlLED("LED1_ON", res);
});

app.post("/api/led/1/off", function (req, res) {
    controlLED("LED1_OFF", res);
});

// ================= LED 2 =================

app.post("/api/led/2/on", function (req, res) {
    controlLED("LED2_ON", res);
});

app.post("/api/led/2/off", function (req, res) {
    controlLED("LED2_OFF", res);
});

// ================= LED 3 =================

app.post("/api/led/3/on", function (req, res) {
    controlLED("LED3_ON", res);
});

app.post("/api/led/3/off", function (req, res) {
    controlLED("LED3_OFF", res);
});

// ================= LED 4 =================

app.post("/api/led/4/on", function (req, res) {
    controlLED("LED4_ON", res);
});

app.post("/api/led/4/off", function (req, res) {
    controlLED("LED4_OFF", res);
});

// ================= ALL LED =================

app.post("/api/led/all/on", function (req, res) {
    controlLED("ALL_ON", res);
});

app.post("/api/led/all/off", function (req, res) {
    controlLED("ALL_OFF", res);
});

// ================= SERVER =================

app.listen(PORT, "0.0.0.0", function () {

    console.log("==============================");
    console.log("Smart House API Server");
    console.log("Server running on port:", PORT);
    console.log("http://localhost:" + PORT);
    console.log("==============================");
});