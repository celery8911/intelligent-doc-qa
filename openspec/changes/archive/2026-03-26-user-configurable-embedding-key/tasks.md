## 1. Database Schema Migration

- [x] 1.1 Add embeddingApiBase column to aiProviderConfig table (text, nullable)
- [x] 1.2 Add embeddingApiKey column to aiProviderConfig table (text, nullable)
- [x] 1.3 Add embeddingModel column to aiProviderConfig table (text, nullable, default: "text-embedding-3-small")
- [x] 1.4 Create and run Drizzle migration
- [x] 1.5 Verify migration in local database

## 2. Backend - Config Manager Updates

- [x] 2.1 Update configManager.getConfig() to return embedding fields (embeddingApiBase, embeddingApiKey, embeddingModel)
- [x] 2.2 Update configManager.saveConfig() to accept and store embedding configuration
- [x] 2.3 Add embedding key encryption/decryption using existing AES-256-GCM utilities
- [x] 2.4 Add embedding key masking for API responses (e.g., "sk-1****")
- [x] 2.5 Update config validation to handle embedding fields
- [x] 2.6 Add logging for embedding config operations

## 3. Backend - Embedding Key Validation

- [x] 3.1 Create validateEmbeddingKey() function in configManager
- [x] 3.2 Implement test embedding call to OpenAI API
- [x] 3.3 Handle validation errors (invalid key, insufficient permissions, network errors)
- [x] 3.4 Return validation result with specific error messages

## 4. Backend - Document Manager Updates

- [x] 4.1 Update embedDocument() to check for user embedding configuration
- [x] 4.2 Implement fallback logic: use user key if configured, otherwise use server key
- [x] 4.3 Add logging when fallback to server key occurs
- [x] 4.4 Handle embedding errors with user key (do NOT fall back to server key)
- [x] 4.5 Pass user's embeddingModel to OpenAI API call
- [x] 4.6 Update error messages to indicate which key source failed

## 5. Backend - tRPC Router Updates

- [x] 5.1 Update config.get endpoint to return embedding configuration
- [x] 5.2 Update config.save endpoint to accept embedding configuration
- [x] 5.3 Add config.validateEmbeddingKey endpoint for frontend validation
- [x] 5.4 Ensure single transaction for saving both chat and embedding config

## 6. Frontend - Fetch Stitch Design

- [x] 6.1 Download Stitch design for embedding configuration section
- [x] 6.2 Extract component structure and styling from Stitch export
- [x] 6.3 Identify reusable components from existing config page

## 7. Frontend - Embedding Config Component

- [x] 7.1 Create EmbeddingConfiguration component in apps/web/src/components/config/
- [x] 7.2 Add form fields: API Endpoint URL, Secret API Key, Model Version
- [x] 7.3 Implement API key masking display (e.g., "sk-1****")
- [x] 7.4 Add help text: "Embedding is used for document vectorization during upload"
- [x] 7.5 Add tooltip explaining difference between embedding and chat providers
- [x] 7.6 Add note about fallback behavior when no key configured
- [x] 7.7 Style component following Stitch design and shadcn/ui patterns

## 8. Frontend - Config Page Integration

- [x] 8.1 Add EmbeddingConfiguration section to apps/web/src/app/config/page.tsx
- [x] 8.2 Position section below AI Orchestration section
- [x] 8.3 Add section header: "Embedding Configuration"
- [x] 8.4 Ensure consistent spacing and layout with existing sections

## 9. Frontend - State Management

- [x] 9.1 Extend useProviderConfig hook to manage embedding state
- [x] 9.2 Add embeddingApiBase, embeddingApiKey, embeddingModel state variables
- [x] 9.3 Update loadConfig() to fetch embedding configuration
- [x] 9.4 Update saveConfig() to save embedding configuration
- [x] 9.5 Update discardChanges() to revert embedding configuration
- [x] 9.6 Update isDirty logic to track embedding config changes
- [x] 9.7 Add validation call to backend before saving

## 10. Frontend - Error Handling

- [x] 10.1 Display validation errors for invalid API key
- [x] 10.2 Display validation errors for invalid endpoint URL
- [x] 10.3 Show specific error messages from backend (e.g., "Invalid API key", "Insufficient permissions")
- [x] 10.4 Add error state to embedding config form
- [x] 10.5 Prevent saving when validation fails

## 11. Testing

- [ ] 11.1 Test embedding config save with valid API key
- [ ] 11.2 Test embedding config save with invalid API key
- [ ] 11.3 Test embedding config save with invalid endpoint URL
- [ ] 11.4 Test document upload with user embedding key
- [ ] 11.5 Test document upload without user embedding key (fallback to server key)
- [ ] 11.6 Test document upload with expired user key (should fail, no fallback)
- [ ] 11.7 Test config page UI: view, edit, save, discard
- [ ] 11.8 Test API key masking in UI
- [ ] 11.9 Test encryption/decryption of embedding API key
- [ ] 11.10 Verify logging for fallback scenarios

Note: Manual testing recommended - run `pnpm dev` and test the UI flow

## 12. Documentation

- [x] 12.1 Update README with embedding configuration instructions
- [x] 12.2 Add note about cost control with user-provided keys
- [x] 12.3 Document fallback behavior in AGENTS.md
- [x] 12.4 Update .env.example with embedding configuration note
