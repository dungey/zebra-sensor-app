// Zebra ZS300 Temperature Monitor - Cloud API Integration
// Based on Zebra Developer Guide P1131383-02EN

class ZebraSensorApp {
    constructor() {
        // Bluetooth properties (for direct mode)
        this.device = null;
        this.server = null;
        this.characteristic = null;
        
        // State
        this.isConnected = false;
        this.currentTemperature = null;
        this.readingCount = 0;
        this.sentCount = 0;
        
        // Connection mode: 'direct' or 'cloud'
        this.connectionMode = 'direct';
        
        // Zebra Cloud API configuration
        this.zebraClientKey = '';
        this.zebraSensorSerial = '';
        this.zebraTaskId = '';
        this.zebraSensorId = '';
        this.zebraAutoRefresh = false;
        this.refreshInterval = null;
        
        // Zebra Cloud API endpoints
        this.ZEBRA_API_BASE = 'https://api.zebra.com/v2';
        this.ZEBRA_DATA_API_BASE = 'https://api.zebra.com/v2/data';
        
        // SAP BTP configuration
        this.sapEndpoint = '';
        this.sapApiKey = '';
        this.autoSend = false;
        
        // Standard Bluetooth UUIDs (for direct mode)
        this.BHTS_SERVICE_UUID = '00001809-0000-1000-8000-00805f9b34fb';
        this.BHTS_CHAR_UUID = '00002a1c-0000-1000-8000-00805f9b34fb';
        
        this.init();
    }
    
    init() {
        // Get DOM elements
        this.elements = {
            connectBtn: document.getElementById('connectBtn'),
            disconnectBtn: document.getElementById('disconnectBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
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
            clearLogBtn: document.getElementById('clearLogBtn'),
            modeRadios: document.querySelectorAll('input[name="connectionMode"]'),
            modeBadge: document.getElementById('modeBadge'),
            zebraCloudConfig: document.getElementById('zebraCloudConfig'),
            zebraClientKey: document.getElementById('zebraClientKey'),
            zebraSensorSerial: document.getElementById('zebraSensorSerial'),
            zebraTaskId: document.getElementById('zebraTaskId'),
            zebraAutoRefresh: document.getElementById('zebraAutoRefresh'),
            sensorInfo: document.getElementById('sensorInfo'),
            sensorId: document.getElementById('sensorId'),
            sensorSerial: document.getElementById('sensorSerial'),
            batteryLevel: document.getElementById('batteryLevel'),
            firmwareVersion: document.getElementById('firmwareVersion')
        };
        
        // Check Web Bluetooth support for direct mode
        if (!navigator.bluetooth) {
            this.log('Web Bluetooth not supported (Direct mode unavailable)', 'error');
        }
        
        // Event listeners
        this.elements.connectBtn.addEventListener('click', () => this.connect());
        this.elements.disconnectBtn.addEventListener('click', () => this.disconnect());
        this.elements.refreshBtn.addEventListener('click', () => this.refreshCloudData());
        this.elements.sendManualBtn.addEventListener('click', () => this.sendToSAP(true));
        this.elements.clearLogBtn.addEventListener('click', () => this.clearLog());
        
        // Mode selection listeners
        this.elements.modeRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.connectionMode = e.target.value;
                this.updateModeUI();
                this.log(`Mode: ${this.connectionMode === 'direct' ? 'Direct Bluetooth' : 'Zebra Cloud API'}`, 'info');
            });
        });
        
        // Zebra Cloud configuration listeners
        this.elements.zebraClientKey.addEventListener('change', (e) => {
            this.zebraClientKey = e.target.value.trim();
            this.saveConfiguration();
        });
        
        this.elements.zebraSensorSerial.addEventListener('change', (e) => {
            this.zebraSensorSerial = e.target.value.trim();
            this.saveConfiguration();
        });
        
        this.elements.zebraTaskId.addEventListener('change', (e) => {
            this.zebraTaskId = e.target.value.trim();
            this.saveConfiguration();
        });
        
        this.elements.zebraAutoRefresh.addEventListener('change', (e) => {
            this.zebraAutoRefresh = e.target.checked;
            this.saveConfiguration();
        });
        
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
        this.log('Select mode and click Connect', 'info');
    }
    
    updateModeUI() {
        this.elements.modeBadge.textContent = this.connectionMode === 'direct' ? 
            'Mode: Direct Bluetooth' : 'Mode: Zebra Cloud API';
        
        this.elements.zebraCloudConfig.style.display = this.connectionMode === 'cloud' ? 'block' : 'none';
        this.elements.refreshBtn.style.display = this.connectionMode === 'cloud' ? 'inline-block' : 'none';
        
        this.saveConfiguration();
    }
    
    async connect() {
        if (this.connectionMode === 'direct') {
            await this.connectDirectBluetooth();
        } else {
            await this.connectZebraCloud();
        }
    }
    
    async connectDirectBluetooth() {
        if (!navigator.bluetooth) {
            this.log('Web Bluetooth not supported', 'error');
            alert('Web Bluetooth not supported in this browser.');
            return;
        }
        
        try {
            this.log('Requesting Bluetooth device...', 'info');
            this.updateStatus('connecting', 'Connecting...');
            this.elements.connectBtn.disabled = true;
            
            this.device = await navigator.bluetooth.requestDevice({
                filters: [
                    { namePrefix: 'ZS300' },
                    { namePrefix: 'Zebra' },
                    { services: [this.BHTS_SERVICE_UUID] }
                ],
                optionalServices: [this.BHTS_SERVICE_UUID, 'battery_service']
            });
            
            this.log(`Selected: ${this.device.name}`, 'success');
            
            this.device.addEventListener('gattserverdisconnected', () => this.onDisconnected());
            
            this.server = await this.device.gatt.connect();
            const service = await this.server.getPrimaryService(this.BHTS_SERVICE_UUID);
            this.characteristic = await service.getCharacteristic(this.BHTS_CHAR_UUID);
            
            await this.characteristic.startNotifications();
            this.characteristic.addEventListener('characteristicvaluechanged', (e) => {
                this.handleBHTSTemperatureChange(e);
            });
            
            this.isConnected = true;
            this.updateStatus('connected', `Connected: ${this.device.name}`);
            this.elements.connectBtn.disabled = true;
            this.elements.disconnectBtn.disabled = false;
            
            this.log('Connected successfully', 'success');
            
        } catch (error) {
            this.log(`Connection failed: ${error.message}`, 'error');
            this.updateStatus('disconnected', 'Not Connected');
            this.elements.connectBtn.disabled = false;
        }
    }
    
    async connectZebraCloud() {
        try {
            if (!this.zebraClientKey) {
                alert('Please enter Zebra Client Key');
                return;
            }
            
            if (!this.zebraSensorSerial) {
                alert('Please enter Sensor Serial Number');
                return;
            }
            
            this.log('Connecting to Zebra Cloud...', 'info');
            this.updateStatus('connecting', 'Connecting...');
            this.elements.connectBtn.disabled = true;
            
            const sensorData = await this.getZebraSensorInfo();
            
            if (sensorData) {
                this.zebraSensorId = sensorData.id;
                this.updateSensorInfo(sensorData);
                await this.getLatestTemperature();
                
                this.isConnected = true;
                this.updateStatus('connected', `Connected: ${this.zebraSensorSerial}`);
                this.elements.connectBtn.disabled = true;
                this.elements.disconnectBtn.disabled = false;
                this.elements.sensorInfo.style.display = 'block';
                
                if (this.zebraAutoRefresh) {
                    this.startAutoRefresh();
                }
                
                this.log('Connected to Zebra Cloud', 'success');
            }
            
        } catch (error) {
            this.log(`Cloud connection failed: ${error.message}`, 'error');
            this.updateStatus('disconnected', 'Not Connected');
            this.elements.connectBtn.disabled = false;
        }
    }
    
    async getZebraSensorInfo() {
        const url = `${this.ZEBRA_API_BASE}/devices/environmental-sensors?text_filter=${this.zebraSensorSerial}&size=1`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'apikey': this.zebraClientKey,
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.sensors && data.sensors.length > 0) {
            return data.sensors[0];
        } else {
            throw new Error('Sensor not found. Ensure it is enrolled.');
        }
    }
    
    async getLatestTemperature() {
        const sensorData = await this.getZebraSensorInfo();
        
        if (sensorData.unverified && sensorData.unverified.last_temperature !== null) {
            const temp = sensorData.unverified.last_temperature;
            
            if (temp === 327.67) {
                this.log('Sensor initializing...', 'info');
                return;
            }
            
            this.processTemperature(temp, 'Zebra Cloud');
        }
    }
    
    async refreshCloudData() {
        if (!this.isConnected || this.connectionMode !== 'cloud') return;
        
        this.log('Refreshing...', 'info');
        await this.getLatestTemperature();
    }
    
    startAutoRefresh() {
        if (this.refreshInterval) clearInterval(this.refreshInterval);
        
        this.refreshInterval = setInterval(() => {
            this.refreshCloudData();
        }, 30000);
        
        this.log('Auto-refresh: ON', 'info');
    }
    
    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }
    
    updateSensorInfo(data) {
        this.elements.sensorId.textContent = data.id || 'N/A';
        this.elements.sensorSerial.textContent = data.serial_number || 'N/A';
        this.elements.batteryLevel.textContent = data.battery_level || 'N/A';
        this.elements.firmwareVersion.textContent = data.firmware_revision || 'N/A';
    }
    
    disconnect() {
        if (this.connectionMode === 'direct' && this.device && this.device.gatt.connected) {
            this.device.gatt.disconnect();
        } else {
            this.stopAutoRefresh();
        }
        
        this.onDisconnected();
    }
    
    onDisconnected() {
        this.stopAutoRefresh();
        this.isConnected = false;
        this.device = null;
        this.updateStatus('disconnected', 'Not Connected');
        this.elements.connectBtn.disabled = false;
        this.elements.disconnectBtn.disabled = true;
        this.elements.sensorInfo.style.display = 'none';
        this.log('Disconnected', 'info');
    }
    
    handleBHTSTemperatureChange(event) {
        const value = event.target.value;
        const flags = value.getUint8(0);
        const tempUnit = flags & 0x01;
        
        let temp = tempUnit === 0 ? 
            value.getFloat32(1, true) : 
            (value.getFloat32(1, true) - 32) * 5/9;
        
        this.processTemperature(temp, 'Direct Bluetooth');
    }
    
    processTemperature(temperature, source) {
        if (isNaN(temperature) || temperature < -50 || temperature > 100) {
            this.log(`Invalid temp: ${temperature}°C`, 'error');
            return;
        }
        
        this.currentTemperature = temperature;
        this.readingCount++;
        this.updateTemperatureDisplay(temperature);
        
        if (this.autoSend && this.sapEndpoint) {
            this.sendToSAP(false);
        }
        
        this.log(`${source}: ${temperature.toFixed(2)}°C`, 'success');
    }
    
    updateTemperatureDisplay(celsius) {
        const fahrenheit = (celsius * 9/5) + 32;
        this.elements.temperatureValue.textContent = celsius.toFixed(1);
        this.elements.temperatureFahrenheit.textContent = fahrenheit.toFixed(1);
        this.elements.lastUpdate.textContent = new Date().toLocaleTimeString();
        this.elements.readingCount.textContent = this.readingCount;
    }
    
    async sendToSAP(manual = false) {
        if (!this.sapEndpoint || this.currentTemperature === null) {
            this.log('Cannot send to SAP', 'error');
            return;
        }
        
        try {
            const data = {
                deviceId: this.zebraSensorId || (this.device ? this.device.id : 'unknown'),
                deviceName: this.zebraSensorSerial || (this.device ? this.device.name : 'unknown'),
                temperature: this.currentTemperature,
                unit: 'celsius',
                timestamp: new Date().toISOString(),
                readingCount: this.readingCount,
                connectionMode: this.connectionMode,
                source: this.connectionMode === 'cloud' ? 'Zebra Cloud' : 'Direct Bluetooth'
            };
            
            const headers = { 'Content-Type': 'application/json' };
            if (this.sapApiKey) headers['Authorization'] = `Bearer ${this.sapApiKey}`;
            
            const response = await fetch(this.sapEndpoint, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                this.sentCount++;
                this.elements.sentCount.textContent = this.sentCount;
                this.elements.lastSent.textContent = new Date().toLocaleTimeString();
                this.log(`Sent to SAP (${response.status})`, 'success');
            } else {
                this.log(`SAP error: ${response.status}`, 'error');
            }
            
        } catch (error) {
            this.log(`SAP send failed: ${error.message}`, 'error');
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
            autoSend: this.autoSend,
            connectionMode: this.connectionMode,
            zebraClientKey: this.zebraClientKey,
            zebraSensorSerial: this.zebraSensorSerial,
            zebraTaskId: this.zebraTaskId,
            zebraAutoRefresh: this.zebraAutoRefresh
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
                this.connectionMode = config.connectionMode || 'direct';
                this.zebraClientKey = config.zebraClientKey || '';
                this.zebraSensorSerial = config.zebraSensorSerial || '';
                this.zebraTaskId = config.zebraTaskId || '';
                this.zebraAutoRefresh = config.zebraAutoRefresh || false;
                
                this.elements.sapEndpoint.value = this.sapEndpoint;
                this.elements.autoSend.checked = this.autoSend;
                
                this.elements.modeRadios.forEach(radio => {
                    if (radio.value === this.connectionMode) radio.checked = true;
                });
                
                this.elements.zebraClientKey.value = this.zebraClientKey;
                this.elements.zebraSensorSerial.value = this.zebraSensorSerial;
                this.elements.zebraTaskId.value = this.zebraTaskId;
                this.elements.zebraAutoRefresh.checked = this.zebraAutoRefresh;
                
                this.updateModeUI();
                this.updateSAPStatus();
                this.log('Configuration loaded', 'info');
            } catch (error) {
                console.error('Load config failed:', error);
            }
        }
    }
}

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new ZebraSensorApp());
} else {
    new ZebraSensorApp();
}
