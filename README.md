# 🌟 LODESTAR

> **3D Digital Twin & Autonomous AI Agent Network for Maritime Route Optimization**

![LodeStar Hero](https://via.placeholder.com/1200x400?text=LODESTAR+-+Maritime+Intelligence+Platform)

---

## 🚀 Problem Statement
Global shipping and maritime logistics face immense inefficiencies due to unpredictable weather, port congestion, and sub-optimal routing. These disruptions result in increased fuel consumption, delayed supply chains, and elevated operational risks.

## 💡 Solution Overview
**LodeStar** is a comprehensive, AI-powered maritime intelligence platform that provides a real-time **3D Digital Twin** of global shipping networks. By combining live vessel tracking with a robust backend powered by a network of **5 Autonomous AI Agents**, LodeStar dynamically optimizes shipping corridors, predicts disruptions, and reroutes vessels in real-time.

---

## ✨ Key Features

- **🌐 3D Digital Twin**: Interactive 3D mapping using Cesium to visualize vessels, ports, and global shipping corridors.
- **🚢 Live Vessel Tracking**: Real-time AIS stream integration for accurate vessel positioning and telemetry.
- **🚦 Shipping Corridor & Congestion Monitoring**: Real-time analysis of global shipping lane traffic and port congestion levels.
- **🔄 AI-Powered Rerouting**: Autonomous agents dynamically calculate optimal routes avoiding bad weather and bottlenecks.
- **🔮 Disruption Scenario Modeller**: Simulate "what-if" scenarios (e.g., Suez Canal blockage, severe storms) to test network resilience and alternative strategies.

---

## 🤖 The LodeStar AI Agent Network (LangGraph)

LodeStar utilizes **LangGraph / LangChain** to orchestrate five specialized AI agents that work collaboratively to ensure maritime efficiency:

1. **🌤️ Weather Agent**: Monitors meteorological data and predicts severe weather events along shipping routes.
2. **🚦 Congestion Agent**: Analyzes port queue lengths and shipping lane traffic density.
3. **🗺️ Routing Agent**: Calculates optimal paths based on fuel efficiency, speed, and safety parameters.
4. **⚠️ Risk Assessment Agent**: Evaluates geopolitical and environmental risks in real-time.
5. **🧠 Executive (Orchestrator) Agent**: Synthesizes insights from all agents to make final go/no-go and rerouting decisions.

---

## 🏗️ Architecture

### 🖥️ Frontend
- **Framework**: Next.js (React)
- **3D Visualization**: Cesium JS
- **Styling**: Tailwind CSS / Vanilla CSS
- **Integration**: REST APIs & WebSockets for live updates.

### ⚙️ Backend
- **Framework**: FastAPI (Python)
- **AI Orchestration**: LangGraph & LangChain
- **LLM Engine**: OpenAI (GPT-4)
- **Data Integration**: AISStream (Real-time Vessel Data)

### 📊 System Workflow
1. **Data Ingestion**: AISStream feeds real-time telemetry into the FastAPI backend.
2. **Analysis**: The LangGraph Agent Network evaluates current routes against weather, risk, and congestion data.
3. **Optimization**: The Routing Agent generates alternatives if disruptions are predicted.
4. **Visualization**: The Next.js frontend renders the 3D Digital Twin with the new optimized routes.

---

## 📁 Project Structure

```
LodeStar/
├── backend/            # FastAPI server & LangGraph AI agents
├── docs/               # System architecture & technical documentation
├── models/             # ML models and training configurations
├── notebooks/          # Jupyter notebooks for data exploration & training
├── public/             # Static frontend assets (Cesium data, images)
├── src/                # Next.js frontend components and pages
├── .env.example        # Environment variables template
├── package.json        # Frontend dependencies
└── docker-compose.yml  # Container orchestration
```

---

## 🛠️ Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/AishwaryaK2211/LODESTAR_ET_HACKATHON.git
cd LODESTAR_ET_HACKATHON
```

### 2. Environment Configuration
Copy the `.env.example` file and configure your keys:
```bash
cp .env.example .env.local
```
*Note: You will need API keys for OpenAI, Cesium Ion, and AISStream.*

### 3. Frontend Setup
```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```
*The frontend will be available at http://localhost:3000*

### 4. Backend Setup
```bash
cd backend
# Create a virtual environment
python -m venv venv
source venv/bin/activate  # On Windows use `venv\Scripts\activate`

# Install dependencies
pip install -r requirements.txt

# Run the FastAPI server
uvicorn main:app --reload
```
*The backend API and Swagger Docs will be available at http://localhost:8000/docs*

### 5. ML Models & Notebooks
To explore the data and models:
```bash
cd notebooks
jupyter notebook
```

---

## 🔮 Future Scope
- **Predictive Maintenance**: Integrating IoT sensor data from vessels to predict mechanical failures.
- **Carbon Tracking**: Real-time emissions tracking for ESG compliance.
- **Automated Fleet Command**: Direct integration with autonomous shipping navigation systems.

---
*Built with ❤️ for the ET Hackathon*
