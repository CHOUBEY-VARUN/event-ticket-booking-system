import { randomUUID } from 'node:crypto';
import { tokenService } from '../../src/auth/tokens';
export const eventSecret = 'event-test-only-secret-material-32-bytes';
export const bearer = (role: 'ADMIN' | 'USER' = 'ADMIN') => `Bearer ${tokenService(eventSecret).sign({id:randomUUID(),email:'fixture@example.com',role})}`;
export const eventInput = () => ({eventCode:`EV-${randomUUID()}`.toUpperCase(),name:'Concert',venue:'Hall',category:'Music',startsAt:new Date(Date.now()+86400000).toISOString(),ticketPricePaise:'9007199254740993',totalSeats:10});
