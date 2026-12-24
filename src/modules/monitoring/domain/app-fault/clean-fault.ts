import { createHash } from 'node:crypto';
import type { FaultSourceEnum } from './enums/fault-source.enum';

export interface RawFault {
  source: FaultSourceEnum;
  message: string;
  stack?: string;
  /** The page or endpoint where it happened. */
  path: string;
  browser?: string;
  labId?: string | null;
}

export interface CleanFault extends Omit<RawFault, 'stack'> {
  stack: string;
  /** Equal for the same fault, so a repeat is counted instead of listed again. */
  fingerprint: string;
}

const KEPT_STACK_LINES = 12;
const MAX_MESSAGE_LENGTH = 300;

/** A quoted word is kept only where it can name nothing but code. Any other quote may be what someone typed. */
const QUOTED = /(\b(?:reading|setting|constraint|column|relation) )?(["'`])(?:(?!\2).)*\2/g;
const cleanMessage = (message: string): string =>
  message
    .split('\n')[0]
    .replace(QUOTED, (quote: string, codeWord?: string) => (codeWord ? quote : '"…"'))
    .replace(/\S+@\S+/g, '…')
    .replace(/\+?\d[\d\s-]{2,}\d/g, '#')
    .slice(0, MAX_MESSAGE_LENGTH);

/** Only the lines that name a place in the code: the first lines of a stack repeat the message. */
const cleanStack = (stack = ''): string =>
  stack
    .split('\n')
    .filter((line) => /^\s*at .*:\d+/.test(line) || /^[^\s]*@\S+:\d+:\d+$/.test(line.trim()))
    .slice(0, KEPT_STACK_LINES)
    .map((line) => line.trim().replace(/\?[^:)\s]*/g, ''))
    .join('\n');

/** Keeps only parts written like our own addresses. Searches, ids, names and the secret part of a patient's link go. */
const cleanPath = (path: string): string =>
  path
    .split(/[?#]/)[0]
    .split('/')
    .map((part) => (part === '' || /^(?=.{1,20}$)([a-z]+(-[a-z]+)*|v\d)$/.test(part) ? part : ':id'))
    .join('/')
    .slice(0, 200);

/** What may be kept about a fault. Nothing that a patient or a member of staff typed. */
export function cleanFault(fault: RawFault): CleanFault {
  const message = cleanMessage(fault.message);
  const stack = cleanStack(fault.stack);
  const place = stack.split('\n')[0] || cleanPath(fault.path);
  return {
    ...fault,
    message,
    stack,
    path: cleanPath(fault.path),
    browser: fault.browser?.slice(0, 300),
    fingerprint: createHash('sha256').update([fault.source, message, place].join('|')).digest('hex'),
  };
}
