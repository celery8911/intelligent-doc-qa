## Why

Currently, document embedding uses a server-side OpenAI API key from environment variables, meaning all users consume the platform owner's tokens. This creates unsustainable cost exposure for public deployments and prevents users from controlling their own embedding costs.

## What Changes

- Add embedding provider configuration to the system config UI
- Allow users to configure their own OpenAI API key for document vectorization
- Support fallback to server-side key for backward compatibility (optional mode)
- Update config management to store and encrypt embedding API keys separately from chat API keys
- Modify document upload flow to use user-configured embedding key when available

## Capabilities

### New Capabilities
- `embedding-config`: User-configurable embedding provider settings including API key, endpoint, and model selection

### Modified Capabilities
- `config-management`: Extend existing config system to support embedding provider configuration alongside chat provider settings

## Impact

- **Backend**: 
  - `packages/api/src/modules/configManager.ts` - Add embedding config CRUD operations
  - `packages/api/src/modules/documentManager.ts` - Use user's embedding key for vectorization
  - `packages/db/src/schema/config.ts` - Add embedding config fields to database schema
  
- **Frontend**:
  - `apps/web/src/app/config/page.tsx` - Add embedding configuration section using Stitch design
  - `apps/web/src/hooks/useProviderConfig.ts` - Extend to handle embedding config state
  
- **Database**: New columns in config table for embedding provider settings
- **Security**: Embedding API keys encrypted with same AES-256-GCM mechanism as chat keys
