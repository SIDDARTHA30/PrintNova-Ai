# PrintNova AI — Printer & Scanner Hardware Architecture

## Printer Adapter Interface
- **MockPrinterAdapter**: Simulates physical page feeding, paper consumption, and error states without physical hardware.
- **CUPSPrinterAdapter**: Interfaces with Linux CUPS spooler (`lp`, `lpstat`). Support for duplexing, color mode selection, and A4/A3 paper tray selection.

## Scanner Adapter Interface
- **MockScannerAdapter**: Generates encrypted SVG document scans for testing.
- **SANEScannerAdapter**: Interfaces with Linux SANE daemon (`scanimage`).
