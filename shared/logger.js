const chalk = require('chalk');
const ora = require('ora');
const boxen = require('boxen');

class Logger {
  static success(message) {
    console.log(chalk.green('✅ ' + message));
  }

  static error(message) {
    console.log(chalk.red('❌ ' + message));
  }

  static warning(message) {
    console.log(chalk.yellow('⚠️  ' + message));
  }

  static info(message) {
    console.log(chalk.blue('ℹ️  ' + message));
  }

  static spinner(text) {
    return ora(text).start();
  }

  static box(message, options = {}) {
    console.log(boxen(message, {
      padding: 1,
      margin: 1,
      borderStyle: 'round',
      borderColor: 'cyan',
      ...options
    }));
  }

  static header(message) {
    console.log('\n' + chalk.bold.cyan('━'.repeat(50)));
    console.log(chalk.bold.cyan(message));
    console.log(chalk.bold.cyan('━'.repeat(50)) + '\n');
  }

  static divider() {
    console.log(chalk.gray('─'.repeat(50)));
  }
}

module.exports = Logger;