import { handleLeadPost } from '../src/lib/api/handlers.js';
import { createVercelPostHandler } from '../src/lib/api/vercelAdapter.js';

export default createVercelPostHandler({
  service: 'lead',
  healthPayload: { mode: 'email_only' },
  handlePost: handleLeadPost,
});
