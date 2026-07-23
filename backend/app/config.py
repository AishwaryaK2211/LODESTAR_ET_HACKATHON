import os
from dotenv import load_dotenv

# Load root Next.js .env.local (parent directory)
load_dotenv(dotenv_path="../.env.local")
load_dotenv()

class Settings:
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
    AISSTREAM_API_KEY = os.getenv("AISSTREAM_API_KEY", "bf277df4efb7f36442006f261d57bf3a72e758c6")
    NEWS_API_KEY = os.getenv("NEWS_API_KEY", "")
    FRED_API_KEY = os.getenv("FRED_API_KEY", "")
    EIA_API_KEY = os.getenv("EIA_API_KEY", "")
    ALPHA_VANTAGE_API_KEY = os.getenv("ALPHA_VANTAGE_API_KEY", "")
    WINDY_API_KEY = os.getenv("WINDY_API_KEY", "")
    OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")
    CESIUM_ION_TOKEN = os.getenv("NEXT_PUBLIC_CESIUM_ION_TOKEN", "")
    OPENROUTESERVICE_API_KEY = os.getenv("OPENROUTESERVICE_API_KEY", "")
    NASA_FIRMS_API_KEY = os.getenv("NASA_FIRMS_API_KEY", "")

settings = Settings()
