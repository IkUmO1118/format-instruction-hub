#!/bin/bash

API_URL="http://localhost:3000/api"

# Function to format JSON output (works without jq)
format_json() {
  if command -v jq >/dev/null 2>&1; then
    if [ "$1" ]; then
      jq "$1"
    else
      jq .
    fi
  elif command -v python3 >/dev/null 2>&1; then
    python3 -m json.tool 2>/dev/null || cat
  else
    cat
  fi
}

# Function to extract value from JSON (works without jq)
extract_json_value() {
  local json="$1"
  local key="$2"
  if command -v jq >/dev/null 2>&1; then
    echo "$json" | jq -r ".$key"
  elif command -v python3 >/dev/null 2>&1; then
    echo "$json" | python3 -c "
import json, sys
try:
    data = json.load(sys.stdin)
    print(data.get('$key', ''))
except:
    print('')
" 2>/dev/null
  else
    echo ""
  fi
}

echo "=== Benchmark API Test Suite ==="
echo "Testing CRUD operations for benchmark datasets"
echo

# Health check
echo "1. Health check"
curl -s -X GET http://localhost:3000/health | format_json
echo

# Get existing benchmarks
echo "2. Get existing benchmarks (for reference)"
curl -s -X GET "$API_URL/benchmarks" | format_json
echo

# Create new benchmark dataset
echo "3. Create new benchmark dataset"
CREATE_RESPONSE=$(curl -s -X POST $API_URL/benchmarks \
  -H "Content-Type: application/json" \
  -d '{
    "input_text": "映画「千と千尋の神隠し」について、監督、公開年、興行収入を抽出してください。${formatInstruction}",
    "expected_schema": {
      "title": "string",
      "director": "string", 
      "year": "number",
      "box_office": "string"
    },
    "createdById": 1,
    "organizationId": 1
  }')

echo "$CREATE_RESPONSE" | format_json
BENCHMARK_ID=$(extract_json_value "$CREATE_RESPONSE" "id")

echo "Created benchmark ID: $BENCHMARK_ID"
echo

# Read - Get benchmark by ID
echo "4. Get benchmark by ID"
if [ -n "$BENCHMARK_ID" ]; then
  curl -s -X GET $API_URL/benchmarks/$BENCHMARK_ID | format_json
else
  echo "No BENCHMARK_ID available"
fi
echo

# Get all benchmarks
echo "5. Get all benchmarks"
curl -s -X GET "$API_URL/benchmarks" | format_json
echo

# Delete the test benchmark
echo "6. Delete test benchmark"
if [ -n "$BENCHMARK_ID" ]; then
  DELETE_RESPONSE=$(curl -s -X DELETE $API_URL/benchmarks/$BENCHMARK_ID)
  echo "$DELETE_RESPONSE"
  echo "Test benchmark deleted (ID: $BENCHMARK_ID)"
else
  echo "No BENCHMARK_ID available for deletion"
fi
echo

# Verify deletion
echo "7. Verify benchmark deletion (should return 404)"
if [ -n "$BENCHMARK_ID" ]; then
  curl -s -X GET $API_URL/benchmarks/$BENCHMARK_ID | format_json
else
  echo "No BENCHMARK_ID available for verification"
fi
echo

echo "=== Test Suite Complete ==="