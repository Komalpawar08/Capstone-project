import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../../');
const WORKSPACE_DIR = path.resolve(PROJECT_ROOT, 'workspace');

/**
 * Sanitizes a client name to be safe for directory names.
 * Allows alphanumeric characters, spaces, underscores, and hyphens.
 * Replaces other characters with underscores.
 */
export function sanitizeClientName(name) {
  if (typeof name !== 'string') return '';
  // Basic trim and replace invalid chars
  let sanitized = name.trim().replace(/[^a-zA-Z0-9_\-\s]/g, '_');
  // Replace multiple spaces/underscores with a single underscore
  sanitized = sanitized.replace(/[\s_]+/g, '_');
  return sanitized;
}

/**
 * Validates that a resolved path is strictly inside the workspace directory.
 * Throws an error if a path traversal attempt is detected.
 */
export function validateSecurePath(targetPath) {
  const absoluteTarget = path.resolve(targetPath);
  const absoluteWorkspace = path.resolve(WORKSPACE_DIR);

  if (!absoluteTarget.startsWith(absoluteWorkspace)) {
    throw new Error('Security Violation: Attempted to access a path outside the secure workspace.');
  }
  return absoluteTarget;
}

/**
 * Validates client onboarding input.
 */
export function validateOnboardingInput(data) {
  const errors = [];
  
  if (!data.client_name || typeof data.client_name !== 'string' || data.client_name.trim().length === 0) {
    errors.push('Client name is required and must be a non-empty string.');
  }
  
  if (data.email && (typeof data.email !== 'string' || !data.email.includes('@'))) {
    errors.push('Email is invalid.');
  }
  
  if (!data.project_name || typeof data.project_name !== 'string' || data.project_name.trim().length === 0) {
    errors.push('Project name is required.');
  }
  
  if (!data.requirements || typeof data.requirements !== 'string' || data.requirements.trim().length === 0) {
    errors.push('Project requirements are required.');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
