import type { Scenario } from '../engine/types.ts';
import { locked, mismatch, notFound, writeFails } from './failures.ts';
import { registrationScenario } from './registration.ts';

export const scenarios: Scenario[] = [registrationScenario, notFound, mismatch, writeFails, locked];
