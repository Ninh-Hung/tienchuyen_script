#!/bin/bash

set -e

echo "🧪 Testing tienchuyen-scripts Installation"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test Node.js
echo "Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✅ Node.js installed: $NODE_VERSION${NC}"
else
    echo -e "${RED}❌ Node.js not found${NC}"
    exit 1
fi

# Test npm
echo "Checking npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✅ npm installed: $NPM_VERSION${NC}"
else
    echo -e "${RED}❌ npm not found${NC}"
    exit 1
fi

# Test Git
echo "Checking Git..."
if command -v git &> /dev/null; then
    GIT_VERSION=$(git --version)
    echo -e "${GREEN}✅ Git installed: $GIT_VERSION${NC}"
else
    echo -e "${RED}❌ Git not found${NC}"
    exit 1
fi

echo ""
echo "Checking dependencies..."

# Check if node_modules exists
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✅ Dependencies installed${NC}"
else
    echo -e "${YELLOW}⚠️  Dependencies not installed${NC}"
    echo "Run: npm install"
fi

echo ""
echo "Checking CLI commands..."

# Test tc-be command
if command -v tc-be &> /dev/null; then
    TC_BE_VERSION=$(tc-be --version)
    echo -e "${GREEN}✅ tc-be available: $TC_BE_VERSION${NC}"
else
    echo -e "${YELLOW}⚠️  tc-be not installed globally${NC}"
    echo "Run: npm install -g ."
fi

# Test tc-fe command
if command -v tc-fe &> /dev/null; then
    TC_FE_VERSION=$(tc-fe --version)
    echo -e "${GREEN}✅ tc-fe available: $TC_FE_VERSION${NC}"
else
    echo -e "${YELLOW}⚠️  tc-fe not installed globally${NC}"
    echo "Run: npm install -g ."
fi

echo ""
echo "Testing file structure..."

# Check required files
REQUIRED_FILES=(
    "package.json"
    "bin/tc-be.js"
    "bin/tc-fe.js"
    "shared/utils.js"
    "shared/git.js"
    "shared/logger.js"
    "shared/changelog.js"
    "backend/commands/setup.js"
    "frontend/commands/setup.js"
)

ALL_EXIST=true
for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅${NC} $file"
    else
        echo -e "${RED}❌${NC} $file ${RED}(missing)${NC}"
        ALL_EXIST=false
    fi
done

echo ""
if [ "$ALL_EXIST" = true ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    echo ""
    echo "Next steps:"
    echo "  1. Install CLI globally: npm install -g ."
    echo "  2. Run: tc-be --help"
    echo "  3. Run: tc-fe --help"
    exit 0
else
    echo -e "${RED}❌ Some tests failed${NC}"
    exit 1
fi