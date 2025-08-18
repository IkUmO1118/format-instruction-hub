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

echo "=== Evaluation API Test Suite ==="
echo "Testing evaluation routes: GET /evaluations and POST /evaluations"
echo

# Health check
echo "1. Health check"
curl -s -X GET http://localhost:3000/health | format_json
echo

# Get existing evaluations
echo "2. Get existing evaluations (for reference)"
curl -s -X GET "$API_URL/evaluations" | format_json
echo

# Create new evaluation
echo "3. Create new evaluation"
CREATE_RESPONSE=$(curl -s -X POST $API_URL/evaluations \
  -H "Content-Type: application/json" \
  -d '{
    "promptId": 2,
    "modelId": 1
  }')

echo "$CREATE_RESPONSE" | format_json
EVALUATION_ID=$(extract_json_value "$CREATE_RESPONSE" "id")

echo "Created evaluation ID: $EVALUATION_ID"
echo

# Get all evaluations after creation
echo "4. Get all evaluations after creation"
curl -s -X GET "$API_URL/evaluations" | format_json
echo

# Create another evaluation with different model
echo "5. Create another evaluation with different model"
CREATE_RESPONSE_2=$(curl -s -X POST $API_URL/evaluations \
  -H "Content-Type: application/json" \
  -d '{
    "promptId": 2,
    "modelId": 2
  }')

echo "$CREATE_RESPONSE_2" | format_json
EVALUATION_ID_2=$(extract_json_value "$CREATE_RESPONSE_2" "id")

echo "Created evaluation ID: $EVALUATION_ID_2"
echo

# Create another evaluation with same promptId and modelId (should mark previous as not latest)
echo "6. Create another evaluation with same promptId and modelId (testing is_latest logic)"
CREATE_RESPONSE_3=$(curl -s -X POST $API_URL/evaluations \
  -H "Content-Type: application/json" \
  -d '{
    "promptId": 2,
    "modelId": 1
  }')

echo "$CREATE_RESPONSE_3" | format_json
EVALUATION_ID_3=$(extract_json_value "$CREATE_RESPONSE_3" "id")

echo "Created evaluation ID: $EVALUATION_ID_3"
echo

# Final check - Get all evaluations
echo "7. Final check - Get all evaluations (should show latest flags correctly)"
curl -s -X GET "$API_URL/evaluations" | format_json
echo

echo "=== DELETE TESTS ==="

# Delete the first test evaluation
echo "8. Delete first test evaluation"
if [ -n "$EVALUATION_ID" ]; then
  DELETE_RESPONSE=$(curl -s -X DELETE $API_URL/evaluations/$EVALUATION_ID)
  echo "$DELETE_RESPONSE"
  echo "Test evaluation deleted (ID: $EVALUATION_ID)"
else
  echo "No EVALUATION_ID available for deletion"
fi
echo

# Delete the second test evaluation
echo "9. Delete second test evaluation"
if [ -n "$EVALUATION_ID_2" ]; then
  DELETE_RESPONSE_2=$(curl -s -X DELETE $API_URL/evaluations/$EVALUATION_ID_2)
  echo "$DELETE_RESPONSE_2"
  echo "Test evaluation deleted (ID: $EVALUATION_ID_2)"
else
  echo "No EVALUATION_ID_2 available for deletion"
fi
echo

# Delete the third test evaluation
echo "10. Delete third test evaluation"
if [ -n "$EVALUATION_ID_3" ]; then
  DELETE_RESPONSE_3=$(curl -s -X DELETE $API_URL/evaluations/$EVALUATION_ID_3)
  echo "$DELETE_RESPONSE_3"
  echo "Test evaluation deleted (ID: $EVALUATION_ID_3)"
else
  echo "No EVALUATION_ID_3 available for deletion"
fi
echo

# Verify all evaluations after deletion
echo "11. Get all evaluations after deletion (should show removed test data)"
curl -s -X GET "$API_URL/evaluations" | format_json
echo

echo "=== Test Suite Complete ==="