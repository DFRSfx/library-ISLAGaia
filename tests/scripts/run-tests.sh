#!/bin/bash

# ISLA GAIA - Run All Tests Script
# This script runs all test suites for the project

set -e  # Exit on error

echo "========================================"
echo "ISLA GAIA - Running All Tests"
echo "========================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Track results
BACKEND_UNIT_PASSED=0
BACKEND_INTEGRATION_PASSED=0
FRONTEND_UNIT_PASSED=0
E2E_PASSED=0

echo "${YELLOW}Step 1: Backend Unit Tests${NC}"
echo "-------------------------------------------"
cd ../isla-gaia-backend
if npm run test:unit 2>&1 | tee ../tests/logs/backend-unit.log; then
    echo "${GREEN}✓ Backend unit tests passed${NC}"
    BACKEND_UNIT_PASSED=1
else
    echo "${RED}✗ Backend unit tests failed${NC}"
fi
echo ""

echo "${YELLOW}Step 2: Backend Integration Tests${NC}"
echo "-------------------------------------------"
if npm run test:integration 2>&1 | tee ../tests/logs/backend-integration.log; then
    echo "${GREEN}✓ Backend integration tests passed${NC}"
    BACKEND_INTEGRATION_PASSED=1
else
    echo "${RED}✗ Backend integration tests failed${NC}"
fi
echo ""

echo "${YELLOW}Step 3: Frontend Unit Tests${NC}"
echo "-------------------------------------------"
cd ../isla-gaia-frontend
if npm run test:unit 2>&1 | tee ../tests/logs/frontend-unit.log; then
    echo "${GREEN}✓ Frontend unit tests passed${NC}"
    FRONTEND_UNIT_PASSED=1
else
    echo "${RED}✗ Frontend unit tests failed${NC}"
fi
echo ""

echo "${YELLOW}Step 4: End-to-End Tests${NC}"
echo "-------------------------------------------"
cd ../tests
if npm run test:e2e 2>&1 | tee logs/e2e.log; then
    echo "${GREEN}✓ E2E tests passed${NC}"
    E2E_PASSED=1
else
    echo "${RED}✗ E2E tests failed${NC}"
fi
echo ""

# Summary
echo "========================================"
echo "Test Results Summary"
echo "========================================"
echo ""
echo "Backend Unit Tests:        $([ $BACKEND_UNIT_PASSED -eq 1 ] && echo "${GREEN}PASSED${NC}" || echo "${RED}FAILED${NC}")"
echo "Backend Integration Tests: $([ $BACKEND_INTEGRATION_PASSED -eq 1 ] && echo "${GREEN}PASSED${NC}" || echo "${RED}FAILED${NC}")"
echo "Frontend Unit Tests:       $([ $FRONTEND_UNIT_PASSED -eq 1 ] && echo "${GREEN}PASSED${NC}" || echo "${RED}FAILED${NC}")"
echo "E2E Tests:                 $([ $E2E_PASSED -eq 1 ] && echo "${GREEN}PASSED${NC}" || echo "${RED}FAILED${NC}")"
echo ""

# Calculate total
TOTAL_PASSED=$((BACKEND_UNIT_PASSED + BACKEND_INTEGRATION_PASSED + FRONTEND_UNIT_PASSED + E2E_PASSED))
TOTAL_TESTS=4

echo "Total: $TOTAL_PASSED/$TOTAL_TESTS test suites passed"
echo ""

# Generate timestamp
TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")
echo "Test run completed at: $TIMESTAMP"

# Exit with error if any test failed
if [ $TOTAL_PASSED -ne $TOTAL_TESTS ]; then
    echo ""
    echo "${RED}Some tests failed. Check logs for details.${NC}"
    exit 1
else
    echo ""
    echo "${GREEN}All tests passed successfully!${NC}"
    exit 0
fi
