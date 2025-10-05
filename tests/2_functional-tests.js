const chai = require('chai');
const chaiHttp = require('chai-http');
const server = require('../server');

chai.use(chaiHttp);
const { assert } = chai;

suite('Pruebas Funcionales', function() {
  let testThreadId;
  let testReplyId;
  
  test('Crear nuevo hilo: POST a /api/threads/{board}', async function() {
    const res = await chai.request(server)
      .post('/api/threads/test-board')
      .send({
        text: 'Hilo de prueba',
        delete_password: 'password123'
      });
    
    assert.equal(res.status, 200);
    testThreadId = res.body._id || res.req.path.split('/').pop();
  });

  test('Ver 10 hilos más recientes: GET a /api/threads/{board}', async function() {
    const res = await chai.request(server)
      .get('/api/threads/test-board');
    
    assert.equal(res.status, 200);
    assert.isArray(res.body);
    assert.isAtMost(res.body.length, 10);
  });

  // Agrega las otras 8 pruebas siguiendo el mismo patrón
});