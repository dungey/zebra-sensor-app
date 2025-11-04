# Zebra ZS300 Temperature Monitor Web App

A web application for connecting to Zebra ZS300 Bluetooth temperature sensors and sending data to SAP BTP services.

## Features

- 📱 Web Bluetooth API integration for ZS300 sensor connectivity
- 🌡️ Real-time temperature monitoring (Celsius and Fahrenheit)
- ☁️ SAP BTP integration via REST API
- 🔄 Auto-send mode for continuous data transmission
- 📊 Activity logging and statistics
- 💾 Configuration persistence (LocalStorage)
- 📱 Responsive design for mobile and desktop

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

### Connecting to the Sensor

1. Click "Connect to Sensor"
2. Select your Zebra ZS300 device from the Bluetooth pairing dialog
3. Wait for connection confirmation
4. Temperature data will start appearing automatically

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
  "readingCount": 42
}
```

### Authentication

The app supports two authentication methods:

1. **Bearer Token** (default)
   - Header: `Authorization: Bearer YOUR_TOKEN`

2. **API Key** (alternative - modify code)
   - Header: `x-api-key: YOUR_KEY`

To change authentication method, edit line 273 in `app.js`:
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

## Bluetooth UUID Configuration

The app uses standard Bluetooth Health Thermometer Service UUIDs:

- **Service UUID:** `00001809-0000-1000-8000-00805f9b34fb`
- **Characteristic UUID:** `00002a1c-0000-1000-8000-00805f9b34fb`

### If Your ZS300 Uses Different UUIDs

You may need to update the UUIDs in `app.js` (lines 25-26):

```javascript
// Find the actual UUIDs using a Bluetooth scanner app
this.TEMPERATURE_SERVICE_UUID = 'YOUR-SERVICE-UUID';
this.TEMPERATURE_CHAR_UUID = 'YOUR-CHARACTERISTIC-UUID';
```

**How to Find the Correct UUIDs:**

1. Use a Bluetooth scanner app (e.g., nRF Connect)
2. Connect to your ZS300 sensor
3. Note the service and characteristic UUIDs
4. Update the values in the code

## Troubleshooting

### "Bluetooth Not Supported" Error
- Ensure you're using a compatible browser (Chrome/Edge)
- Check you're accessing via HTTPS
- Try Chrome on a different platform

### Cannot Find Device
- Make sure the ZS300 is powered on and in pairing mode
- Check that Bluetooth is enabled on your computer/phone
- Ensure the device isn't already connected to another app
- Try searching for "Zebra" or check the exact device name prefix

### Connection Drops
- Keep the sensor within Bluetooth range (typically 10 meters)
- Avoid obstacles between device and sensor
- Check sensor battery level

### SAP BTP Connection Fails
- Verify the endpoint URL is correct
- Check your API key/token is valid
- Ensure CORS is properly configured on SAP BTP
- Check the browser console for detailed error messages

### No Temperature Readings
- The UUID configuration may be incorrect for your specific ZS300 model
- Check the browser console for errors
- Use a Bluetooth scanner to verify the correct UUIDs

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
