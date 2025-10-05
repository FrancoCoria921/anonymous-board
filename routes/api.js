const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Esquema para Respuestas
const replySchema = new mongoose.Schema({
  text: String,
  created_on: { type: Date, default: Date.now },
  delete_password: String,
  reported: { type: Boolean, default: false }
});

// Esquema para Hilos
const threadSchema = new mongoose.Schema({
  board: String,
  text: String,
  created_on: { type: Date, default: Date.now },
  bumped_on: { type: Date, default: Date.now },
  reported: { type: Boolean, default: false },
  delete_password: String,
  replies: [replySchema]
});

const Thread = mongoose.model('Thread', threadSchema);

// POST /api/threads/{board}
router.post('/threads/:board', async (req, res) => {
  try {
    const { text, delete_password } = req.body;
    const board = req.params.board;
    
    const newThread = new Thread({
      board,
      text,
      delete_password,
      created_on: new Date(),
      bumped_on: new Date(),
      reported: false,
      replies: []
    });
    
    await newThread.save();
    res.redirect('/b/' + board);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/threads/{board}
router.get('/threads/:board', async (req, res) => {
  try {
    const board = req.params.board;
    const threads = await Thread.find({ board })
      .sort({ bumped_on: -1 })
      .limit(10)
      .select('-reported -delete_password')
      .lean();
    
    // Procesar para limitar respuestas a 3 y ocultar campos
    threads.forEach(thread => {
      thread.replycount = thread.replies.length;
      thread.replies = thread.replies
        .sort((a, b) => new Date(b.created_on) - new Date(a.created_on))
        .slice(0, 3)
        .map(reply => ({
          _id: reply._id,
          text: reply.text,
          created_on: reply.created_on
        }));
    });
    
    res.json(threads);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/threads/{board}
router.delete('/threads/:board', async (req, res) => {
  try {
    const { thread_id, delete_password } = req.body;
    const thread = await Thread.findById(thread_id);
    
    if (!thread) {
      return res.status(404).send('hilo no encontrado');
    }
    
    if (thread.delete_password !== delete_password) {
      return res.send('incorrect password');
    }
    
    await Thread.findByIdAndDelete(thread_id);
    res.send('success');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/threads/{board} - Reportar hilo
router.put('/threads/:board', async (req, res) => {
  try {
    const { thread_id } = req.body;
    await Thread.findByIdAndUpdate(thread_id, { reported: true });
    res.send('success');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/replies/{board}
router.post('/replies/:board', async (req, res) => {
  try {
    const { thread_id, text, delete_password } = req.body;
    const board = req.params.board;
    
    const newReply = {
      _id: new mongoose.Types.ObjectId(),
      text,
      delete_password,
      created_on: new Date(),
      reported: false
    };
    
    await Thread.findByIdAndUpdate(
      thread_id,
      { 
        $push: { replies: newReply },
        $set: { bumped_on: new Date() }
      }
    );
    
    res.redirect('/b/' + board + '/' + thread_id);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/replies/{board}
router.get('/replies/:board', async (req, res) => {
  try {
    const { thread_id } = req.query;
    const thread = await Thread.findById(thread_id)
      .select('-reported -delete_password -replies.reported -replies.delete_password');
    
    if (!thread) {
      return res.status(404).send('hilo no encontrado');
    }
    
    res.json(thread);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/replies/{board}
router.delete('/replies/:board', async (req, res) => {
  try {
    const { thread_id, reply_id, delete_password } = req.body;
    const thread = await Thread.findById(thread_id);
    
    if (!thread) {
      return res.status(404).send('hilo no encontrado');
    }
    
    const reply = thread.replies.id(reply_id);
    if (!reply) {
      return res.status(404).send('respuesta no encontrada');
    }
    
    if (reply.delete_password !== delete_password) {
      return res.send('incorrect password');
    }
    
    reply.text = '[eliminado]';
    await thread.save();
    res.send('success');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/replies/{board} - Reportar respuesta
router.put('/replies/:board', async (req, res) => {
  try {
    const { thread_id, reply_id } = req.body;
    const thread = await Thread.findById(thread_id);
    
    if (!thread) {
      return res.status(404).send('hilo no encontrado');
    }
    
    const reply = thread.replies.id(reply_id);
    if (!reply) {
      return res.status(404).send('respuesta no encontrada');
    }
    
    reply.reported = true;
    await thread.save();
    res.send('success');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;