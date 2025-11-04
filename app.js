// Zebra ZS300 Temperature Monitor with SAP BTP Integration

class ZebraSensorApp {
    constructor() {
        // Bluetooth properties
        this.device = null;
        this.server = null;
        this.service = null;
        this.characteristic = null;
        
        // State
        this.isConnected = false;
        this.currentTemperature = null;
        this.readingCount = 0;
        this.sentCount = 0;
        
        // SAP BTP configuration
        this.sapEndpoint = '';
        this.sapApiKey = '';
        this.autoSend = false;
        
        // Standard Bluetooth Temperature Service UUID (if ZS300 uses standard)
        // You may need to adjust these based on Zebra's actual implementation
        this.TEMPERATURE_SERVICE_UUID = '00001809-0000-1000-8000-00805f9b34fb'; // Health Thermometer Service
        this.TEMPERATURE_CHAR_UUID = '00002a1c-0000-1000-8000-00805f9b34fb'; // Temperature Measurement
        
        // Alternative: Generic service UUIDs (uncomment if needed)
        // this.TEMPERATURE_SERVICE_UUID = '0000180a-0000-1000-8000-00805f9b34fb';
        // this.TEMPERATURE_CHAR_UUID = '00002a00-0000-1000-8000-00805f9b34fb';
        
        this.init();
    }
    
    init() {
        // Get DOM elements
        this.elements = {
            connectBtn: document.getElementById('connectBtn'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            statusText: document.getElementById('statusText'),
            statusDot: document.querySelector('.status-dot'),
            temperatureValue: document.getElementById('temperatureValue'),
            temperatureFahrenheit: document.getElementById('temperatureFahrenheit'),
            lastUpdate: document.getElementById('lastUpdate'),
            readingCount: document.getElementById('readingCount'),
            sapEndpoint: document.getElementById('sapEndpoint'),
            sapApiKey: document.getElementById('sapApiKey'),
            autoSend: document.getElementById('autoSend'),
            sendManualBtn: document.getElementById('sendManualBtn'),
            sapStatus: document.getElementById('sapStatus'),
            lastSent: document.getElementById('lastSent'),
            sentCount: document.getElementById('sentCount'),
            logContainer: document.getElementById('logContainer'),
            clearLogBtn: document.getElementById('clearLogBtn')
        };
        
        // Check Web Bluetooth support
        if (!navigator.bluetooth) {
            this.log('Web Bluetooth is not supported in this browser', 'error');
            this.elements.connectBtn.disabled = true;
            this.elements.connectBtn.textContent = 'Bluetooth Not Supported';
            alert('Web Bluetooth is not supported in this browser. Please use Chrome on Android, Windows, macOS, or Chrome OS.');
            return;
        }
        
        // Event listeners
        this.elements.connectBtn.addEventListener('click', () => this.connect());
        this.elements.disconnectBtn.addEventListener('click', () => this.disconnect());
        this.elements.sendManualBtn.addEventListener('click', () => this.sendToSAP(true));
        this.elements.clearLogBtn.addEventListener('click', () => this.clearLog());
        
        // SAP configuration listeners
        this.elements.sapEndpoint.addEventListener('change', (e) => {
            this.sapEndpoint = e.target.value.trim();
            this.updateSAPStatus();
        });
        
        this.elements.sapApiKey.addEventListener('change', (e) => {
            this.sapApiKey = e.target.value.trim();
        });
        
        this.elements.autoSend.addEventListener('change', (e) => {
            this.autoSend = e.target.checked;
            this.log(`Auto-send ${this.autoSend ? 'enabled' : 'disabled'}`, 'info');
        });
        
        // Load saved configuration
        this.loadConfiguration();
        
        this.log('Application initialized', 'info');
        this.log('Click "Connect to Sensor" to begin', 'info');
    }
    
    async connect() {
        try {
            this.log('Requesting Bluetooth device...', 'info');
            this.updateStatus('connecting', 'Connecting...');
            this.elements.connectBtn.disabled = true;
            
            // Request device with optional services
            // Note: You may need to adjust the filters based on your specific ZS300 model
            this.device = await navigator.bluetooth.requestDevice({
                filters: [
                    { namePrefix: 'ZS300' },
                    { namePrefix: 'Zebra' }
                ],
                optionalServices: [
                    this.TEMPERATURE_SERVICE_UUID,
                    '0000180a-0000-1000-8000-00805f9b34fb', // Device Information
                    'battery_service'
                ]
            });
            
            this.log(`Selected device: ${this.device.name}`, 'success');
            
            // Add disconnect listener
            this.device.addEventListener('gattserverdisconnected', () => {
                this.onDisconnected();
            });
            
            // Connect to GATT server
            this.log('Connecting to GATT server...', 'info');
            this.server = await this.device.gatt.connect();
            this.log('Connected to GATT server', 'success');
            
            // Get temperature service
            this.log('Getting temperature service...', 'info');
            this.service = await this.server.getPrimaryService(this.TEMPERATURE_SERVICE_UUID);
            this.log('Temperature service found', 'success');
            
            // Get temperature characteristic
            this.log('Getting temperature characteristic...', 'info');
            this.characteristic = await this.service.getCharacteristic(this.TEMPERATURE_CHAR_UUID);
            this.log('Temperature characteristic found', 'success');
            
            // Start notifications
            await this.characteristic.startNotifications();
            this.characteristic.addEventListener('characteristicvaluechanged', (event) => {
                this.handleTemperatureChange(event);
            });
            
            this.isConnected = true;
            this.updateStatus('connected', `Connected to ${this.device.name}`);
            this.elements.connectBtn.disabled = true;
            this.elements.disconnectBtn.disabled = false;
            
            this.log('Successfully connected and listening for temperature data', 'success');
            
        } catch (error) {
            this.log(`Connection failed: ${error.message}`, 'error');
            this.updateStatus('disconnected', 'Disconnected');
            this.elements.connectBtn.disabled = false;
            console.error('Connection error:', error);
        }
    }
    
    async disconnect() {
        if (this.device && this.device.gatt.connected) {
            this.device.gatt.disconnect();
            this.log('Disconnected from sensor', 'info');
        }
        this.onDisconnected();
    }
    
    onDisconnected() {
        this.isConnected = false;
        this.device = null;
        this.server = null;
        this.service = null;
        this.characteristic = null;
        
        this.updateStatus('disconnected', 'Disconnected');
        this.elements.connectBtn.disabled = false;
        this.elements.disconnectBtn.disabled = true;
        
        this.log('Device disconnected', 'info');
    }
    
    handleTemperatureChange(event) {
        const value = event.target.value;
        
        // Parse temperature data
        // Standard Health Thermometer format: first byte is flags, next 4 bytes are temperature
        const flags = value.getUint8(0);
        const temperatureUnit = flags & 0x01; // 0 = Celsius, 1 = Fahrenheit
        
        let temperature;
        if (temperatureUnit === 0) {
            // Temperature in Celsius (IEEE-11073 32-bit float)
            temperature = value.getFloat32(1, true);
        } else {
            // Temperature in Fahrenheit (convert to Celsius)
            temperature = (value.getFloat32(1, true) - 32) * 5/9;
        }
        
        this.currentTemperature = temperature;
        this.readingCount++;
        
        // Update display
        this.updateTemperatureDisplay(temperature);
        
        // Auto-send to SAP if enabled
        if (this.autoSend && this.sapEndpoint) {
            this.sendToSAP(false);
        }
        
        this.log(`Temperature reading: ${temperature.toFixed(2)}°C`, 'success');
    }
    
    updateTemperatureDisplay(celsius) {
        const fahrenheit = (celsius * 9/5) + 32;
        
        this.elements.temperatureValue.textContent = celsius.toFixed(1);
        this.elements.temperatureFahrenheit.textContent = fahrenheit.toFixed(1);
        this.elements.lastUpdate.textContent = new Date().toLocaleTimeString();
        this.elements.readingCount.textContent = this.readingCount;
    }
    
    async sendToSAP(manual = false) {
        if (!this.sapEndpoint) {
            this.log('SAP endpoint not configured', 'error');
            return;
        }
        
        if (this.currentTemperature === null) {
            this.log('No temperature data to send', 'error');
            return;
        }
        
        try {
            const data = {
                deviceId: this.device ? this.device.id : 'unknown',
                deviceName: this.device ? this.device.name : 'unknown',
                temperature: this.currentTemperature,
                unit: 'celsius',
                timestamp: new Date().toISOString(),
                readingCount: this.readingCount
            };
            
            const headers = {
                'Content-Type': 'application/json'
            };
            
            // Add API key if provided
            if (this.sapApiKey) {
                headers['Authorization'] = `Bearer ${this.sapApiKey}`;
                // Alternative: headers['x-api-key'] = this.sapApiKey;
            }
            
            this.log(`Sending data to SAP BTP...${manual ? ' (manual)' : ''}`, 'info');
            
            const response = await fetch(this.sapEndpoint, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                this.sentCount++;
                this.elements.sentCount.textContent = this.sentCount;
                this.elements.lastSent.textContent = new Date().toLocaleTimeString();
                this.log(`Data sent successfully to SAP BTP (${response.status})`, 'success');
            } else {
                const errorText = await response.text();
                this.log(`SAP BTP error: ${response.status} - ${errorText}`, 'error');
            }
            
        } catch (error) {
            this.log(`Failed to send to SAP BTP: ${error.message}`, 'error');
            console.error('SAP send error:', error);
        }
    }
    
    updateStatus(status, text) {
        this.elements.statusText.textContent = text;
        this.elements.statusDot.className = `status-dot ${status}`;
    }
    
    updateSAPStatus() {
        if (this.sapEndpoint) {
            this.elements.sapStatus.textContent = 'Configured ✓';
            this.elements.sapStatus.style.color = '#28a745';
            this.saveConfiguration();
        } else {
            this.elements.sapStatus.textContent = 'Not configured';
            this.elements.sapStatus.style.color = '#dc3545';
        }
    }
    
    log(message, type = 'info') {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        
        const timestamp = document.createElement('span');
        timestamp.className = 'log-timestamp';
        timestamp.textContent = new Date().toLocaleTimeString();
        
        const text = document.createElement('span');
        text.textContent = message;
        
        entry.appendChild(timestamp);
        entry.appendChild(text);
        
        this.elements.logContainer.insertBefore(entry, this.elements.logContainer.firstChild);
        
        // Limit log entries to 50
        while (this.elements.logContainer.children.length > 50) {
            this.elements.logContainer.removeChild(this.elements.logContainer.lastChild);
        }
    }
    
    clearLog() {
        this.elements.logContainer.innerHTML = '';
        this.log('Log cleared', 'info');
    }
    
    saveConfiguration() {
        const config = {
            sapEndpoint: this.sapEndpoint,
            autoSend: this.autoSend
        };
        localStorage.setItem('zebraSensorConfig', JSON.stringify(config));
    }
    
    loadConfiguration() {
        const saved = localStorage.getItem('zebraSensorConfig');
        if (saved) {
            try {
                const config = JSON.parse(saved);
                this.sapEndpoint = config.sapEndpoint || '';
                this.autoSend = config.autoSend || false;
                
                this.elements.sapEndpoint.value = this.sapEndpoint;
                this.elements.autoSend.checked = this.autoSend;
                
                this.updateSAPStatus();
                this.log('Configuration loaded', 'info');
            } catch (error) {
                console.error('Failed to load configuration:', error);
            }
        }
    }
}

// Initialize the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new ZebraSensorApp();
    });
} else {
    new ZebraSensorApp();
}
