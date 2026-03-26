## Context

The system currently uses a single server-side OpenAI API key (from `OPENAI_API_KEY` environment variable) for all document embedding operations. This creates cost exposure for platform owners when deployed publicly. The existing config system already handles chat provider configuration with encrypted API key storage, which can be extended to support embedding configuration.

Current architecture:
- Config stored in PostgreSQL with AES-256-GCM encryption
- Chat provider config: provider type, API base, API key, model name
- Document embedding: hardcoded to use `env.OPENAI_API_KEY`
- UI: Config page at `/config` with provider selection

## Goals / Non-Goals

**Goals:**
- Allow users to configure their own embedding API key to control costs
- Maintain backward compatibility with server-side key as fallback
- Reuse existing encryption and config management infrastructure
- Follow Stitch design system for UI consistency
- Support only OpenAI embeddings initially (current provider)

**Non-Goals:**
- Support for alternative embedding providers (Cohere, HuggingFace, etc.)
- Per-document embedding provider selection
- Embedding cost tracking or quota management
- Migration of existing embeddings to new keys

## Decisions

### Decision 1: Extend Existing Config Schema vs. Separate Table

**Choice**: Extend existing `aiProviderConfig` table with embedding-specific columns

**Rationale**:
- Simpler data model - one config record per user
- Reuses existing encryption infrastructure
- Easier to maintain consistency (single transaction for all config updates)
- UI can show both chat and embedding config in one page

**Alternatives Considered**:
- Separate `embeddingConfig` table: More normalized but adds complexity for minimal benefit
- Store in JSON column: Less type-safe, harder to query

### Decision 2: Fallback Strategy

**Choice**: Use user key if configured, otherwise fall back to server key

**Rationale**:
- Backward compatible with existing deployments
- Allows gradual migration
- Server key can serve as demo/trial mode
- Simpler error handling (no need to block uploads if user key missing)

**Alternatives Considered**:
- Require user key always: Breaking change, poor UX for new users
- No fallback: Forces immediate configuration, blocks existing workflows

### Decision 3: UI Layout

**Choice**: Add "Embedding Configuration" section below "AI Orchestration" on config page

**Rationale**:
- Follows existing page structure
- Clear separation between chat and embedding config
- Uses Stitch design for consistency
- Minimal changes to existing UI code

**Alternatives Considered**:
- Separate page: Adds navigation complexity
- Tabs: Overkill for two sections
- Inline with chat config: Confusing, different purposes

### Decision 4: API Key Validation

**Choice**: Validate embedding key on save by making test embedding call

**Rationale**:
- Immediate feedback to user
- Prevents invalid keys from being stored
- Consistent with chat provider validation pattern

**Alternatives Considered**:
- No validation: Poor UX, errors only on document upload
- Async validation: More complex, delayed feedback

## Risks / Trade-offs

**Risk**: Users may not understand they need to configure embedding key separately from chat key
→ **Mitigation**: Add clear UI messaging explaining embedding is used for document upload, chat for Q&A. Include tooltip/help text.

**Risk**: Existing documents were embedded with server key, new documents with user key may have inconsistent vector space
→ **Mitigation**: Document in UI that changing embedding key doesn't re-embed existing documents. Consider future feature for re-embedding.

**Risk**: Fallback to server key may mask configuration issues
→ **Mitigation**: Log when fallback occurs. Add optional "require user key" mode for production deployments.

**Trade-off**: Only supporting OpenAI limits flexibility
→ **Acceptable**: 95% of users use OpenAI embeddings. Can extend to other providers in future without breaking changes.

**Trade-off**: No per-document provider selection
→ **Acceptable**: Rare use case. All documents in a workspace typically use same embedding model for consistency.

## Migration Plan

**Phase 1: Database Schema**
1. Add columns to `aiProviderConfig` table:
   - `embeddingApiBase` (text, nullable)
   - `embeddingApiKey` (text, nullable, encrypted)
   - `embeddingModel` (text, nullable, default: "text-embedding-3-small")
2. Run migration, existing rows get NULL values (fallback to server key)

**Phase 2: Backend Implementation**
1. Update `configManager` to handle embedding config CRUD
2. Modify `documentManager.embedDocument()` to:
   - Check for user embedding config
   - Fall back to server key if not configured
   - Log which key source is used
3. Add validation endpoint for embedding key

**Phase 3: Frontend Implementation**
1. Fetch Stitch design for embedding config section
2. Add embedding config form to `/config` page
3. Update `useProviderConfig` hook to manage embedding state
4. Add save/discard logic for embedding config

**Phase 4: Testing & Rollout**
1. Test with user key, server key fallback, and invalid key scenarios
2. Deploy to staging
3. Update documentation
4. Deploy to production (non-breaking, backward compatible)

**Rollback Strategy**:
- Database changes are additive (nullable columns), safe to rollback code
- If issues found, can disable UI feature flag without data loss
- Server key fallback ensures existing functionality continues

## Open Questions

None - design is straightforward extension of existing patterns.
