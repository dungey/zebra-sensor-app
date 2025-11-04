# Zebra ZS300 Temperature Monitor Web App

A web application for connecting to Zebra ZS300 Bluetooth temperature sensors and sending data to SAP BTP services. Supports both standard Bluetooth Health Thermometer Service (BHTS) and Zebra's proprietary Developer API.

## Features

- 📱 Dual connection modes: BHTS or Zebra Developer API
- 🔍 Automatic service and characteristic discovery
- 🌡️ Real-time temperature monitoring (Celsius and Fahrenheit)
- ☁️ SAP BTP integration via REST API
- 🔄 Auto-send mode for continuous data transmission
- 🔐 Zebra API key integration
- 📊 Activity logging and statistics
- 💾 Configuration persistence (LocalStorage)
- 📱 Responsive design for mobile and desktop

## Connection Modes

### BHTS Mode (Standard)
Uses the standard Bluetooth Health Thermometer Service (UUID: 0x1809). This is the default mode and works with any BLE device that implements the standard health thermometer profile.

### Zebra API Mode (Advanced)
Connects using Zebra's proprietary service UUIDs. Features:
- **Automatic Discovery**: Leave UUID fields blank to automatically discover services
- **Manual Configuration**: Enter specific service and characteristic UUIDs
- **API Key Support**: Include your Zebra API key for authenticated access
- **Multiple Format Support**: Handles various Zebra temperature data formats

## Browser Compatibility

This app uses the Web Bluetooth API, which is supported in:

- ✅ Chrome/Edge on Android (56+)
- ✅ Chrome/Edge on Windows (70+)
- ✅ Chrome on macOS (56+)
- ✅ Chrome on Chrome OS (56+)
- ✅ Chrome on Linux (56+ with flag enabled)
- ❌ iOS Safari (not supported)

## Setup Instructions

### 1. HTTPS Requirement

Web Bluetooth requires HTTPS. You have several options:

#### Option A: Local Development with ngrok
```bash
# Install ngrok: https://ngrok.com/download
# Run a local server
python3 -m http.server 8000

# In another terminal, expose it via HTTPS
ngrok http 8000
```

#### Option B: GitHub Pages
1. Push this code to a GitHub repository
2. Enable GitHub Pages in Settings > Pages
3. Access via `https://yourusername.github.io/your-repo`

#### Option C: Local HTTPS Server
```bash
# Using Python with SSL
# First, generate self-signed certificate:
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes

# Then run:
python3 server.py  # See below for server.py content
```

### 2. Host the Files

Upload the following files to your web server:
- `index.html`
- `styles.css`
- `app.js`

### 3. Configure SAP BTP

1. Open the web app in Chrome
2. Enter your SAP BTP endpoint URL in the configuration section
3. (Optional) Add your API key if required
4. Enable "Auto-send data to SAP BTP" if desired

## Usage

### Selecting Connection Mode

1. **BHTS Mode** (Default):
   - Select "Bluetooth Health Thermometer Service (BHTS)"
   - Click "Connect to Sensor"
   - Works with standard BLE thermometers

2. **Zebra API Mode**:
   - Select "Zebra ZS300 Developer API"
   - Configure UUIDs (optional - leave blank for auto-discovery)
   - Enter your Zebra API Key if you have one
   - Click "Connect to Sensor"

### Connecting to the Sensor

1. Click "Connect to Sensor"
2. Select your Zebra ZS300 device from the Bluetooth pairing dialog
3. Wait for connection confirmation
4. Temperature data will start appearing automatically

**In Zebra API Mode with Auto-Discovery:**
- The app will discover all available services
- It will log all found services and characteristics
- Check the Activity Log to see discovered UUIDs
- You can then enter specific UUIDs for faster future connections

### Sending Data to SAP BTP

**Manual Mode:**
- Click "Send Current Reading" to send the latest temperature

**Automatic Mode:**
- Check "Auto-send data to SAP BTP"
- Data will be sent automatically with each new reading

## SAP BTP Integration

### Expected Data Format

The app sends JSON data in the following format:

```json
{
  "deviceId": "device-identifier",
  "deviceName": "ZS300-XXXXX",
  "temperature": 23.5,
  "unit": "celsius",
  "timestamp": "2025-11-02T10:30:00.000Z",
  "readingCount": 42,
  "connectionMode": "zebra",
  "zebraApiKey": "your-api-key"
}
```

The `connectionMode` field indicates whether data came from BHTS or Zebra API mode.

### Authentication

The app supports two authentication methods:

1. **Bearer Token** (default)
   - Header: `Authorization: Bearer YOUR_TOKEN`

2. **API Key** (alternative - modify code)
   - Header: `x-api-key: YOUR_KEY`

To change authentication method, edit line 295 in `app.js`:
```javascript
// Bearer token (current)
headers['Authorization'] = `Bearer ${this.sapApiKey}`;

// Or use API key header
headers['x-api-key'] = this.sapApiKey;
```

### CORS Configuration

Your SAP BTP service must allow CORS requests from your web app domain:

```
Access-Control-Allow-Origin: https://your-domain.com
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

## Zebra API Configuration

### Finding Your Service UUIDs

If you don't know your Zebra ZS300's specific UUIDs:

1. **Use Auto-Discovery**:
   - Select "Zebra ZS300 Developer API" mode
   - Leave UUID fields blank
   - Connect to your sensor
   - Check the Activity Log for discovered services and characteristics
   - Copy the UUIDs for future use

2. **Use a Bluetooth Scanner**:
   - Install nRF Connect (Android/iOS) or LightBlue (iOS)
   - Scan for your ZS300 sensor
   - Connect and explore services
   - Note the service and characteristic UUIDs

3. **Refer to Zebra Documentation**:
   - Check your Zebra Developer Guide
   - Look for "Bluetooth Service UUIDs"
   - Common Zebra services:
     - Environmental Sensing: `0000181a-0000-1000-8000-00805f9b34fb`
     - Health Thermometer: `00001809-0000-1000-8000-00805f9b34fb`

### Zebra API Key

If you have a Zebra API key:
1. Enter it in the "Zebra API Key" field
2. It will be included in data sent to SAP BTP
3. This is different from the SAP API key

## Bluetooth UUID Configuration

## Bluetooth UUID Configuration

### BHTS Mode
Uses standard Bluetooth SIG assigned UUIDs:
- **Service UUID:** `00001809-0000-1000-8000-00805f9b34fb` (Health Thermometer)
- **Characteristic UUID:** `00002a1c-0000-1000-8000-00805f9b34fb` (Temperature Measurement)

### Zebra API Mode
Configurable UUIDs (or auto-discovery):
- **Service UUID:** Enter your Zebra-specific service UUID or leave blank
- **Characteristic UUID:** Enter your Zebra-specific characteristic UUID or leave blank

**Supported Zebra Formats:**
- Environmental Sensing Service (0x181A)
- Health Thermometer Service (0x1809)
- Custom Zebra services (discovered automatically)

The app automatically handles multiple temperature data formats:
- IEEE-11073 32-bit float (BHTS standard)
- Signed 16-bit with 0.01°C resolution (Environmental Sensing)
- Unsigned 16-bit with 0.1°C resolution (alternative format)

## Troubleshooting

### "Bluetooth Not Supported" Error
- Ensure you're using a compatible browser (Chrome/Edge)
- Check you're accessing via HTTPS
- Try Chrome on a different platform

### Cannot Find Device
- Make sure the ZS300 is powered on
- **Press and hold the button for 3 seconds** to wake from deep sleep
- LED should blink yellow when ready to pair
- Ensure Bluetooth is enabled on your computer/phone
- Try searching for "Zebra" or "ZS300" prefix

### Connection Drops
- Keep the sensor within Bluetooth range (typically 10 meters)
- Avoid obstacles between device and sensor
- Check sensor battery level
- ZS300 goes to sleep after 3 minutes if not connected

### No Temperature Readings

**In BHTS Mode:**
- Your ZS300 may not support standard BHTS
- Try switching to Zebra API mode

**In Zebra API Mode:**
- Check the Activity Log for discovered UUIDs
- Try auto-discovery (leave UUID fields blank)
- Verify the correct service is being used
- Check if characteristic supports notifications or only read

### Temperature Values Seem Wrong
- Check the Activity Log for the raw data format
- The app tries multiple parsing methods
- Values outside -50°C to +100°C are rejected
- May need to adjust parsing logic for your specific sensor firmware

### SAP BTP Connection Fails
- Verify the endpoint URL is correct
- Check your API key/token is valid
- Ensure CORS is properly configured on SAP BTP
- Check the browser console for detailed error messages

## Development

### Local Testing Server (with HTTPS)

Create `server.py`:

```python
import http.server
import ssl

server_address = ('localhost', 8000)
httpd = http.server.HTTPServer(server_address, http.server.SimpleHTTPRequestHandler)

# Use the certificate generated earlier
httpd.socket = ssl.wrap_socket(httpd.socket,
                                server_side=True,
                                certfile='cert.pem',
                                keyfile='key.pem',
                                ssl_version=ssl.PROTOCOL_TLS)

print("Server running at https://localhost:8000")
httpd.serve_forever()
```

Run with: `python3 server.py`

### Browser Console Debugging

Open Chrome DevTools (F12) to see:
- Bluetooth connection logs
- Temperature data parsing
- SAP API responses
- Any errors or warnings

## Security Notes

- **API Keys**: Never commit API keys to public repositories
- **HTTPS**: Always use HTTPS in production
- **Validation**: Validate all data before sending to SAP BTP
- **Error Handling**: Monitor failed requests and implement retry logic

## Customization

### Changing Temperature Display Units

Edit `updateTemperatureDisplay()` in `app.js` to show only Fahrenheit or add Kelvin.

### Modifying Data Payload

Edit the `data` object in `sendToSAP()` method (line 260) to include additional fields.

### Styling

Modify `styles.css` to match your corporate branding or preferences.

## Support

For issues specific to:
- **Zebra ZS300**: Contact Zebra Technologies support
- **Web Bluetooth API**: Check [MDN documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)
- **SAP BTP**: Consult SAP documentation or support

## License

This is a demonstration application. Adapt as needed for your use case.

## Version

Version 1.0.0 - November 2025
