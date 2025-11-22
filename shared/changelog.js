const fs = require('fs-extra');
const path = require('path');
const Utils = require('./utils');

class Changelog {
  constructor(workspacePath) {
    this.changelogPath = path.join(workspacePath, 'dev', 'CHANGELOG.md');
  }

  // Initialize CHANGELOG.md if not exists
  async initialize(type = 'be') {
    if (await fs.pathExists(this.changelogPath)) {
      return;
    }

    const template = type === 'be' ? this.getBackendTemplate() : this.getFrontendTemplate();
    await fs.ensureDir(path.dirname(this.changelogPath));
    await fs.writeFile(this.changelogPath, template);
  }

  getBackendTemplate() {
    return `# Development Changelog

## Features Log

| STT | Branch | Người Tạo | Thời Gian Tạo | Thời Gian Merge | Status |
|-----|--------|-----------|---------------|-----------------|--------|

## Merge History

`;
  }

  getFrontendTemplate() {
    return `# Development Changelog

## Features Log

| STT | Branch | Người Tạo | Backend Port | Thời Gian Tạo | Thời Gian Merge | Status |
|-----|--------|-----------|--------------|---------------|-----------------|--------|

## Merge History

`;
  }

  // Log feature creation
  async logFeatureCreated(featureName, developer, port = null) {
    await this.initialize(port ? 'fe' : 'be');
    
    const content = await fs.readFile(this.changelogPath, 'utf-8');
    const lines = content.split('\n');
    
    // Get next STT
    const featureLines = lines.filter(line => line.match(/^\| \d+ \|/));
    const stt = featureLines.length + 1;
    
    const timestamp = Utils.getTimestamp();
    const date = Utils.getDate();
    
    // Find table separator line
    const separatorIndex = lines.findIndex(line => line.match(/^\|-----|/));
    
    // Create new feature row
    let newRow;
    if (port) {
      newRow = `| ${stt} | feature/${featureName} | ${developer} | ${port} | ${timestamp} | - | 🚧 In Progress |`;
    } else {
      newRow = `| ${stt} | feature/${featureName} | ${developer} | ${timestamp} | - | 🚧 In Progress |`;
    }
    
    lines.splice(separatorIndex + 1, 0, newRow);
    
    // Add to merge history
    const historyIndex = lines.findIndex(line => line.includes('## Merge History'));
    const dateHeaderIndex = lines.findIndex(line => line === `### ${date}`);
    
    const time = timestamp.split(' ')[1];
    const historyEntry = port 
      ? `- 🌿 **feature/${featureName}** created by ${developer} at ${time} (Backend: ${port})`
      : `- 🌿 **feature/${featureName}** created by ${developer} at ${time}`;
    
    if (dateHeaderIndex === -1) {
      // Add new date section
      lines.splice(historyIndex + 1, 0, '', `### ${date}`, historyEntry);
    } else {
      // Add to existing date section
      lines.splice(dateHeaderIndex + 1, 0, historyEntry);
    }
    
    await fs.writeFile(this.changelogPath, lines.join('\n'));
  }

  // Log feature merged
  async logFeatureMerged(featureName, merger) {
    const content = await fs.readFile(this.changelogPath, 'utf-8');
    const lines = content.split('\n');
    
    const timestamp = Utils.getTimestamp();
    const date = Utils.getDate();
    
    // Update feature status in table
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(`feature/${featureName}`) && lines[i].includes('🚧 In Progress')) {
        lines[i] = lines[i].replace('| - | 🚧 In Progress |', `| ${timestamp} | ✅ Merged |`);
        break;
      }
    }
    
    // Add to merge history
    const historyIndex = lines.findIndex(line => line.includes('## Merge History'));
    const dateHeaderIndex = lines.findIndex(line => line === `### ${date}`);
    
    const time = timestamp.split(' ')[1];
    const historyEntry = `- ✅ **feature/${featureName}** merged to dev by ${merger} at ${time}`;
    
    if (dateHeaderIndex === -1) {
      lines.splice(historyIndex + 1, 0, '', `### ${date}`, historyEntry);
    } else {
      lines.splice(dateHeaderIndex + 1, 0, historyEntry);
    }
    
    await fs.writeFile(this.changelogPath, lines.join('\n'));
  }

  // Get statistics
  async getStats() {
    const content = await fs.readFile(this.changelogPath, 'utf-8');
    
    const totalFeatures = (content.match(/🌿/g) || []).length;
    const mergedFeatures = (content.match(/✅ Merged/g) || []).length;
    const inProgress = (content.match(/🚧 In Progress/g) || []).length;
    
    return {
      total: totalFeatures,
      merged: mergedFeatures,
      inProgress: inProgress
    };
  }
}

module.exports = Changelog;