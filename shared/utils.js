const os = require('os');
const path = require('path');
const fs = require('fs-extra');

class Utils {
  // Get home directory (cross-platform)
  static getHomeDir() {
    return os.homedir();
  }

  // Get workspace path
static getWorkspacePath(type, customPath = null) {
  // Nếu có customPath, dùng nó
  if (customPath) {
    return path.resolve(customPath);
  }

  // Nếu có biến môi trường TC_WORKSPACE, dùng nó
  if (process.env.TC_WORKSPACE) {
    return path.resolve(process.env.TC_WORKSPACE);
  }

  // Mặc định: dùng thư mục hiện tại
  // (phù hợp cho git worktree setup)
  return process.cwd();
}

// Hoặc nếu vẫn muốn giữ logic tên workspace cũ làm fallback:
static getWorkspacePath(type, customPath = null) {
  // 1. Ưu tiên: customPath từ options
  if (customPath) {
    return path.resolve(customPath);
  }

  // 2. Biến môi trường TC_WORKSPACE
  if (process.env.TC_WORKSPACE) {
    return path.resolve(process.env.TC_WORKSPACE);
  }

  // 3. Biến môi trường theo type cụ thể
  const envVar = `TC_${type.toUpperCase()}_WORKSPACE`;
  if (process.env[envVar]) {
    return path.resolve(process.env[envVar]);
  }

  // 4. Fallback: thư mục hiện tại
  return process.cwd();
}

// Helper: Get workspace name by type
static getWorkspaceName(type) {
  const workspaceNames = {
    'be': 'tienchuyenbe',
    'web': 'tienchuyenweb',
    'admin': 'tienchuvenadmin',
    'app': 'tienchuyenapp'
  };
  return workspaceNames[type] || `tienchuyen${type}`;
}

// Helper: Get default repo URL by type
static getDefaultRepoUrl(type) {
  const repos = {
    'be': 'git@github.com-ninhhung.ciec:Ninh-Hung/tienchuyenbe.git',
    'web': 'git@github.com-ninhhung.ciec:Ninh-Hung/tienchuyenweb.git',
    'admin': 'git@github.com-ninhhung.ciec:Ninh-Hung/tienchuvenadmin.git',
    'app': 'git@github.com-ninhhung.ciec:Ninh-Hung/tienchuyenapp.git'
  };
  return repos[type];
}

  // Get current timestamp
  static getTimestamp() {
    const now = new Date();
    return now.toISOString().slice(0, 16).replace('T', ' ');
  }

  // Get current date
  static getDate() {
    return new Date().toISOString().slice(0, 10);
  }

  // Get git user name
  static async getGitUser() {
    const { execSync } = require('child_process');
    try {
      const name = execSync('git config user.name', { encoding: 'utf-8' }).trim();
      return name || 'Unknown';
    } catch (error) {
      return 'Unknown';
    }
  }

  // Check if port is available
  static async isPortAvailable(port) {
    const net = require('net');
    return new Promise((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.once('listening', () => {
        server.close();
        resolve(true);
      });
      server.listen(port);
    });
  }

  // Read next available port from PORTS.md
  static getNextPort(workspacePath) {
    const portsFile = path.join(workspacePath, 'PORTS.md');
    if (!fs.existsSync(portsFile)) return 8790;
    
    const content = fs.readFileSync(portsFile, 'utf-8');
    const match = content.match(/Next Available Port: (\d+)/);
    return match ? parseInt(match[1]) : 8790;
  }

  // Ensure directory exists
  static ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  // Check if command exists
  static commandExists(command) {
    try {
      const { execSync } = require('child_process');
      execSync(`${command} --version`, { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = Utils;