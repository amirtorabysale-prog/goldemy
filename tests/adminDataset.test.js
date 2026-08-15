import test from 'node:test';
import assert from 'node:assert/strict';
import { datasetDeletionDecision, summarizeDatasetDependencies } from '../server/services/adminDataset.js';

test('dataset with only unused scenarios can be deleted after explicit cascade confirmation', () => {
  const dependencies = summarizeDatasetDependencies({
    scenarios: [
      { status: 'DRAFT', _count: { attempts: 0 } },
      { status: 'PUBLISHED', _count: { attempts: 0 } },
    ],
    _count: { scenarios: 2, exercises: 0 },
  });

  assert.equal(dependencies.canDelete, true);
  assert.equal(datasetDeletionDecision(dependencies).code, 'CONFIRM_CASCADE');
  assert.equal(datasetDeletionDecision(dependencies, { cascade: true }).allowed, true);
});

test('dataset with user history is never physically deleted', () => {
  const dependencies = summarizeDatasetDependencies({
    scenarios: [{ status: 'ARCHIVED', _count: { attempts: 3 } }],
    _count: { scenarios: 1, exercises: 0 },
  });

  assert.equal(dependencies.archivedOnly, true);
  assert.equal(dependencies.canDelete, false);
  assert.equal(datasetDeletionDecision(dependencies, { cascade: true }).code, 'HAS_ATTEMPTS');
});

test('dataset used by a drawing exercise requires unlinking first', () => {
  const dependencies = summarizeDatasetDependencies({
    scenarios: [],
    _count: { scenarios: 0, exercises: 1 },
  });

  assert.equal(dependencies.canDelete, false);
  assert.equal(datasetDeletionDecision(dependencies, { cascade: true }).code, 'USED_BY_EXERCISES');
});
