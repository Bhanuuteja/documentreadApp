# Legal Document Automation

A web application that automates the process of filling legal document templates through an intuitive conversational interface.

## 🚀 Features

- **Document Upload**: Drag & drop or browse to upload .docx files
- **Smart Placeholder Detection**: Automatically identifies 5 placeholder formats: `{NAME}`, `[[NAME]]`, `[NAME]`, `«NAME»`, `${NAME}`
- **Conversational Interface**: Chat-based experience for filling placeholders
- **Intelligent Validation**: Auto-detects and validates emails, phone numbers, dates, and numbers
- **Live Preview**: Review completed document before download
- **Download**: Get filled document as .docx format

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Libraries**:
  - mammoth.js (Document parsing)
  - docxtemplater (Template filling)
  - jszip (Document manipulation)
  - FileSaver.js (File downloads)

## 📁 Project Structure

```
project001/
├── frontend/
│   ├── index.html      # Main HTML structure
│   ├── styles.css      # Application styling
│   └── script.js       # Core functionality
└── README.md
```

## 🚀 Quick Start

1. Clone the repository:
```bash
git clone <your-repo-url>
cd project001
```

2. Open `frontend/index.html` in your browser or use a local server:
```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx serve frontend
```

3. Navigate to `http://localhost:8000` (or appropriate port)

## 📖 How to Use

1. **Upload Document**: Drag & drop or select a .docx file with placeholders
2. **Fill Information**: Answer the chatbot's questions to fill each placeholder
3. **Review**: Preview the completed document
4. **Download**: Get your filled document as .docx

## 🎯 Supported Placeholder Formats

- `{PLACEHOLDER}`
- `[[PLACEHOLDER]]`
- `[PLACEHOLDER]`
- `«PLACEHOLDER»`
- `${PLACEHOLDER}`

## ✨ Features in Detail

### Smart Type Detection
- Email addresses (auto-validation)
- Phone numbers (auto-formatting)
- Dates (flexible parsing, MM/DD/YYYY output)
- Numbers (numeric validation)
- Text (minimum length validation)

### User Experience
- Progress tracking (4 steps)
- Real-time statistics (Total, Filled, Remaining, Complete %)
- Typing indicators
- Smooth animations
- Keyboard shortcuts (Ctrl+Enter to submit)
- Responsive design

## 📝 License

MIT

## 👤 Author

Bhanu
