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

echo "=== Prompt API Test Suite ==="
echo "Testing CRUD operations, filtering, sorting, and pagination"
echo

# Health check
echo "1. Health check"
curl -s -X GET http://localhost:3000/health | format_json
echo

# Get existing data for testing (assuming sample data exists)
echo "2. Get existing prompts (for reference)"
curl -s -X GET "$API_URL/prompts" | format_json
echo

# Create new prompt for testing
echo "3. Create new prompt"
CREATE_RESPONSE=$(curl -s -X POST $API_URL/prompts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test API Prompt",
    "formatInstruction": "# 出力形式\n以下のJSONスキーマで出力してください。\n{\n  \"title\": \"string\",\n  \"director\": \"string\",\n  \"year\": \"number\"\n}",
    "modelId": 3,
    "createdById": 1,
    "benchmarkDatasetId": 1
  }')

echo "$CREATE_RESPONSE" | format_json
PROMPT_ID=$(extract_json_value "$CREATE_RESPONSE" "id")

echo "Created prompt ID: $PROMPT_ID"
echo

# Read - Get prompt by ID
echo "4. Get prompt by ID"
if [ -n "$PROMPT_ID" ]; then
  curl -s -X GET $API_URL/prompts/$PROMPT_ID | format_json
else
  echo "No PROMPT_ID available"
fi
echo

# Update prompt
echo "5. Update prompt"
if [ -n "$PROMPT_ID" ]; then
  curl -s -X PUT $API_URL/prompts/$PROMPT_ID \
    -H "Content-Type: application/json" \
    -d '{
      "title": "Updated Test API Prompt"
    }' | format_json
else
  echo "No PROMPT_ID available"
fi
echo

# Read updated prompt
echo "6. Verify updated prompt"
if [ -n "$PROMPT_ID" ]; then
  curl -s -X GET $API_URL/prompts/$PROMPT_ID | format_json
else
  echo "No PROMPT_ID available"
fi
echo

echo "=== FILTERING TESTS ==="

# Filter by LLM model (GPT)
echo "7. Filter prompts by LLM model (GPT - model ID 1)"
curl -s -X GET "$API_URL/prompts?modelId=1" | format_json
echo

# Filter by LLM model (Claude)
echo "8. Filter prompts by LLM model (Claude - model ID 2)"
curl -s -X GET "$API_URL/prompts?modelId=2" | format_json
echo

# Filter by LLM model (Gemini)
echo "9. Filter prompts by LLM model (Gemini - model ID 3)"
curl -s -X GET "$API_URL/prompts?modelId=3" | format_json
echo

echo "=== SORTING TESTS ==="

# Sort by f1_score descending
echo "10. Sort prompts by f1_score (DESC)"
curl -s -X GET "$API_URL/prompts?sort_by=f1_score&order=DESC" | format_json
echo

# Sort by f1_score ascending
echo "11. Sort prompts by f1_score (ASC)"
curl -s -X GET "$API_URL/prompts?sort_by=f1_score&order=ASC" | format_json
echo

# Sort by created_at descending (newest first)
echo "12. Sort prompts by created_at (DESC - newest first)"
curl -s -X GET "$API_URL/prompts?sort_by=created_at&order=DESC" | format_json
echo

# Sort by created_at ascending (oldest first)
echo "13. Sort prompts by created_at (ASC - oldest first)"
curl -s -X GET "$API_URL/prompts?sort_by=created_at&order=ASC" | format_json
echo

echo "=== PAGINATION TESTS ==="

# Pagination test 1: First page, limit 2
echo "14. Pagination - Page 1, Limit 2"
curl -s -X GET "$API_URL/prompts?page=1&limit=2" | format_json
echo

# Pagination test 2: Second page, limit 2
echo "15. Pagination - Page 2, Limit 2"
curl -s -X GET "$API_URL/prompts?page=2&limit=2" | format_json
echo

# Pagination test 3: Large page size
echo "16. Pagination - Page 1, Limit 10"
curl -s -X GET "$API_URL/prompts?page=1&limit=10" | format_json
echo

echo "=== COMBINED FILTER + SORT + PAGINATION TESTS ==="

# Combined test: Filter by model + sort by f1_score + pagination
echo "17. Combined test: Filter by Claude model + Sort by f1_score DESC + Pagination"
curl -s -X GET "$API_URL/prompts?modelId=2&sort_by=f1_score&order=DESC&page=1&limit=5" | format_json
echo

# Combined test: Sort by created_at + pagination
echo "18. Combined test: Sort by created_at DESC + Pagination (page 1, limit 3)"
curl -s -X GET "$API_URL/prompts?sort_by=created_at&order=DESC&page=1&limit=3" | format_json
echo

echo "=== DELETE TEST ==="

# Delete the test prompt
echo "19. Delete test prompt"
if [ -n "$PROMPT_ID" ]; then
  DELETE_RESPONSE=$(curl -s -X DELETE $API_URL/prompts/$PROMPT_ID)
  echo "$DELETE_RESPONSE"
  echo "Test prompt deleted (ID: $PROMPT_ID)"
else
  echo "No PROMPT_ID available for deletion"
fi
echo

# Verify deletion
echo "20. Verify prompt deletion (should return 404)"
if [ -n "$PROMPT_ID" ]; then
  curl -s -X GET $API_URL/prompts/$PROMPT_ID | format_json
else
  echo "No PROMPT_ID available for verification"
fi
echo

echo "=== Test Suite Complete ==="