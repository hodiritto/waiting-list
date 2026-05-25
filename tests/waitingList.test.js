const request = require('supertest');
const app = require('../src/app');
const WaitingList = require('../src/models/WaitingList');
const { sendEmailTask } = require('../src/services/emailProducer');
const { verifyTurnstileToken } = require('../src/lib/turnstile');

jest.mock('../src/models/WaitingList');
jest.mock('../src/services/emailProducer');
jest.mock('../src/lib/turnstile');

describe('Waiting List API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.AUTHENTICATION = 'false';
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  describe('POST /write', () => {
    it('1. POST signup with valid data -> 201', async () => {
      verifyTurnstileToken.mockResolvedValue(true);
      WaitingList.findOne.mockResolvedValue(null);
      WaitingList.create.mockResolvedValue({ _id: '123', email: 'test@example.com' });
      
      const response = await request(app)
        .post('/write')
        .send({
          email: 'test@example.com',
          name: 'Test',
          type: 'worker',
          cfTurnstileResponse: 'valid-token'
        });
        
      expect(response.status).toBe(201);
    });

    it('2. Email normalization (uppercase -> lowercase)', async () => {
      verifyTurnstileToken.mockResolvedValue(true);
      WaitingList.findOne.mockResolvedValue(null);
      WaitingList.create.mockResolvedValue({ _id: '123', email: 'test@example.com' });
      
      await request(app)
        .post('/write')
        .send({
          email: 'TEST@EXAMPLE.COM',
          cfTurnstileResponse: 'valid-token'
        });
        
      expect(WaitingList.findOne).toHaveBeenCalledWith({ email: 'test@example.com' });
    });

    it('3. Duplicate email -> 409', async () => {
      verifyTurnstileToken.mockResolvedValue(true);
      WaitingList.findOne.mockResolvedValue({ email: 'test@example.com' });
      
      const response = await request(app)
        .post('/write')
        .send({
          email: 'test@example.com',
          cfTurnstileResponse: 'valid-token'
        });
        
      expect(response.status).toBe(409);
    });

    it('4. Invalid/failed Turnstile -> appropriate error status', async () => {
      verifyTurnstileToken.mockResolvedValue(false);
      
      const response = await request(app)
        .post('/write')
        .send({
          email: 'test@example.com',
          cfTurnstileResponse: 'invalid-token'
        });
        
      expect(response.status).toBe(400);
    });

    it('5. Missing required fields -> 400', async () => {
      verifyTurnstileToken.mockResolvedValue(true);
      
      const response = await request(app)
        .post('/write')
        .send({
          cfTurnstileResponse: 'valid-token'
          // email is missing
        });
        
      expect(response.status).toBe(400);
    });

    it('6. Successful signup sends 2 RabbitMQ messages', async () => {
      verifyTurnstileToken.mockResolvedValue(true);
      WaitingList.findOne.mockResolvedValue(null);
      WaitingList.create.mockResolvedValue({ _id: '123', email: 'test@example.com' });
      
      await request(app)
        .post('/write')
        .send({
          email: 'test@example.com',
          name: 'Test',
          cfTurnstileResponse: 'valid-token'
        });
        
      expect(sendEmailTask).toHaveBeenCalledTimes(2);
    });
  });

  describe('GET /', () => {
    it('7. GET list -> admin: 200, non-admin: 403', async () => {
      // Admin request (default when AUTHENTICATION=false)
      process.env.AUTHENTICATION = 'false';
      WaitingList.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([{ email: 'test@test.com' }]) });
      const res1 = await request(app).get('/');
      expect(res1.status).toBe(200);

      // Non-admin request
      process.env.AUTHENTICATION = 'true';
      process.env.INTERNAL_SECRET = 'secret';
      const res2 = await request(app)
        .get('/')
        .set('x-internal-token', 'secret')
        .set('x-user-id', 'mock-id')
        .set('x-user-role', 'user');
      expect(res2.status).toBe(403);
    });
  });

  describe('DELETE /:id', () => {
    it('8. DELETE entry -> admin: 200, not found: 404', async () => {
      process.env.AUTHENTICATION = 'false'; // Admin by default
      
      const mockEntry = { deleteOne: jest.fn() };
      WaitingList.findById.mockResolvedValue(mockEntry);
      
      const res1 = await request(app).delete('/123');
      expect(res1.status).toBe(200);
      expect(mockEntry.deleteOne).toHaveBeenCalled();

      WaitingList.findById.mockResolvedValue(null);
      const res2 = await request(app).delete('/456');
      expect(res2.status).toBe(404);
    });
  });
});
