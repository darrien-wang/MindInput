import requests
import json

# Test with English text that should trigger translation
test_data = {
    'audio': ('test.wav', b'fake_audio_data', 'audio/wav'),
    'template': 'concise_professional',
    'language': 'auto'
}

# Create a form data request that simulates English optimization result
import urllib.parse

# Direct test of the process-voice endpoint with mock data
url = "http://127.0.0.1:8000/process-voice"

# Create form data
files = {'audio': ('test.wav', b'fake_audio_data', 'audio/wav')}
data = {'template': 'concise_professional', 'language': 'auto'}

try:
    response = requests.post(url, files=files, data=data)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")