require('dotenv').config();
const express = require('express')
const app = express()
const cors     = require('cors');
const port = process.env.PORT || 3000;
const mongoose = require('mongoose');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');




// Middleware
app.use(cors());
app.use(express.json());




const uri = `mongodb+srv://${process.env.user_db_username}:${process.env.user_db_password}@cluster0.jbqxasg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;




// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});




async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection

    const eventCollection = client.db("social_service").collection("services_events");
    const joinedCollection = client.db("social_service").collection("joined_events");


    app.get('/events', async (req, res) => {
      const query = {};
      const cursor = eventCollection.find(query);
      const events = await cursor.toArray();
      res.send(events);
    });

    app.post('/events', async (req, res) => {
      const event = req.body;
      console.log(event);
      const result = await eventCollection.insertOne(event);
      res.send(result);
    });

   

    app.get('/events/upcoming', async (req, res) => {
        const now = new Date();

        const events = await eventCollection.aggregate([
            {
            $addFields: {
                eventDate: { $toDate: "$date" } // Convert string to Date
            }
            },
            {
            $match: {
                eventDate: { $gt: now }
            }
            },
            {
            $sort: { eventDate: 1 } // Optional: Sort by date ascending
            }
        ]).toArray();

        res.send(events);
    });


        //get based on  email
    app.get('/events/upcoming/:email', async (req, res) => {
      const email = req.params.email;
      const now = new Date();

      

      const events = await eventCollection.aggregate([
        {
          $addFields: {
            eventDate: { $toDate: "$date" }
          }
        },
        {
          $match: {
            creatorEmail: email,  // or userEmail based on your data
            eventDate: { $gt: now }
          }
        },
        {
          $sort: { eventDate: 1 }
        }
      ]).toArray();

      

      res.send(events);
    });

      //get event based on id
    app.get('/events/:id', async (req, res) => {
        const id = req.params.id;
        const event = await eventCollection.findOne({ _id: new ObjectId(id) });
        res.send(event);
    });

    app.put('/events/:id', async (req, res) => {
        const id = req.params.id;
        const updatedEvent = req.body;
        const query = { _id: new ObjectId(id) };
        
        const updateDoc = {
            $set: {
                title: updatedEvent.title,
                description: updatedEvent.description,
                date: updatedEvent.date,
                location: updatedEvent.location,
                creatorEmail: updatedEvent.creatorEmail
            }
        };
        const result = await eventCollection.updateOne(query, updateDoc);
        res.send(result);
    })

    
    //joined event post
    app.post('/joined-events', async (req, res) => {
        const joinData = req.body;
        const result = await joinedCollection.insertOne(joinData);
        res.send(result);
    });

    //joined event get
    app.get('/joined-events', async (req, res) => {
        const userEmail = req.query.email;

        if (!userEmail) {
            return res.status(400).send({ error: 'Email query parameter is required' });
        }

        const query = { userEmail: userEmail };
        const cursor = joinedCollection.find(query);
        const events = await cursor.toArray();
        res.send(events);
    });

    

   await client.db("admin").command({ ping: 1 });
   console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res) => {
  res.send('Hello from social_service!')
})

app.listen(port, () => {
  console.log(`social_service listening on port ${port}`)
})