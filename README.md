# Monaco Diff Editor with Accept/Reject/Undo

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue.svg)](https://www.typescriptlang.org/)
[![Monaco Editor](https://img.shields.io/badge/Monaco%20Editor-0.54.0-green.svg)](https://microsoft.github.io/monaco-editor/)

A basic code diff editor emo based on Monaco Editor, supporting inline diff display, accept/reject changes, undo operations, and more. Provides a user experience similar to VS Code and Cursor editors.

[Live Demo](https://dimitri-wei-lingfeng.github.io/monaco-inline-diff-editor-with-accept-reject-undo/)

![image](./image.png)

## ✨ Key Features

### 🎯 Interactive Operations
- **Accept/Reject Changes**: Can individually accept or reject each diff block
- **Batch Operations**: Supports one-click accept all changes or reject all changes
- **Undo Functionality**: Complete undo/redo support, can revert to any historical state

## ⚠️ Important Notice

**This repository does not provide an npm package. Please copy the code directly to your project and modify it as needed.**

## 🚀 Quick Start

### Requirements
- Node.js 16.0 or higher
- npm or yarn package manager

### Install Dependencies
```bash
# Clone the project
git clone https://github.com/Dimitri-WEI-Lingfeng/monaco-inline-diff-editor-with-accept-reject-undo
cd monaco-inline-diff-editor-with-accept-reject-undo

# Install dependencies
npm install
```

### Start Development Server
```bash
# Start development server (default port 5173)
npm run dev

```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - Powerful code editor
- [diff](https://github.com/kpdecker/jsdiff) - JavaScript diff calculation library
- [Vite](https://vitejs.dev/) - Fast build tool

---

⭐ If this project is helpful to you, please give us a Star!
