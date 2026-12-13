import {addSeats} from './inventory';
import {book} from '../bookings/service';
import {Router} from 'express';
import type {Database} from '../auth/users';
import {authenticate,requireAdministrator} from '../auth/middleware';
import {tokenService} from '../auth/tokens';
import {createEvent,updateEvent,deleteEvent} from './service';
import {managedEvents,upcoming} from './persistence';
import {searchFilters} from './validation';
export function eventRoutes(db: Database, secret?: string) {
  const router=Router();
  router.use(authenticate(tokenService(secret)));
  router.get('/',async(_req,res)=>{res.json(await upcoming(db));});
  router.get('/admin',requireAdministrator,async(_req,res)=>{res.json(await managedEvents(db));});
  router.get('/search',async(req,res)=>{res.json(await upcoming(db,searchFilters(req.query)));});
  router.post('/',requireAdministrator,async(req,res)=>{res.status(201).json(await createEvent(db,req.body));});
  router.post('/:id/book',async(req,res)=>{res.status(201).json(await book(db,req.params.id,req.identity!.id,req.body));});
  router.post('/:id/add-seats',requireAdministrator,async(req,res)=>{res.json(await addSeats(db,req.params.id,req.body));});
  router.put('/:id',requireAdministrator,async(req,res)=>{res.json(await updateEvent(db,req.params.id,req.body));});
  router.delete('/:id',requireAdministrator,async(req,res)=>{await deleteEvent(db,req.params.id);res.status(204).end();});
  return router;
}
