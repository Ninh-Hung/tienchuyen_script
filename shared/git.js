const simpleGit = require('simple-git');
const path = require('path');

class GitHelper {
  constructor(workspacePath) {
    this.workspacePath = workspacePath;
  }

  // Get git instance for a worktree
  getGit(worktreeName = 'main') {
    const worktreePath = path.join(this.workspacePath, worktreeName);
    return simpleGit(worktreePath);
  }

  // Check if branch exists locally
  async branchExists(branchName) {
    const git = this.getGit();
    const branches = await git.branchLocal();
    return branches.all.includes(branchName);
  }

  // Check if branch exists on remote
  async remoteBranchExists(branchName) {
    const git = this.getGit();
    try {
      await git.fetch();
      const branches = await git.branch(['-r']);
      return branches.all.includes(`origin/${branchName}`);
    } catch {
      return false;
    }
  }

  // Create and push branch
  async createBranch(branchName) {
    const git = this.getGit();
    await git.checkoutLocalBranch(branchName);
    await git.push('origin', branchName, ['--set-upstream']);
  }

  // List all worktrees
  async listWorktrees() {
    const git = this.getGit();
    const output = await git.raw(['worktree', 'list', '--porcelain']);
    const worktrees = [];
    
    const lines = output.split('\n');
    let current = {};
    
    for (const line of lines) {
      if (line.startsWith('worktree ')) {
        if (current.path) worktrees.push(current);
        current = { path: line.substring(9) };
      } else if (line.startsWith('branch ')) {
        current.branch = line.substring(7).replace('refs/heads/', '');
      }
    }
    
    if (current.path) worktrees.push(current);
    return worktrees;
  }

  // Add worktree
  async addWorktree(worktreeName, branchName) {
    const git = this.getGit();
    const worktreePath = path.join(this.workspacePath, worktreeName);
    await git.raw(['worktree', 'add', worktreePath, '-b', branchName]);
    return worktreePath;
  }

  // Remove worktree
  async removeWorktree(worktreeName) {
    const git = this.getGit();
    const worktreePath = path.join(this.workspacePath, worktreeName);
    await git.raw(['worktree', 'remove', worktreePath, '--force']);
  }

  // Prune worktrees
  async pruneWorktrees() {
    const git = this.getGit();
    await git.raw(['worktree', 'prune']);
  }
}

module.exports = GitHelper;