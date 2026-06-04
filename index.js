const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const dotenv = require('dotenv')
dotenv.config()
const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT;
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
const uri = process.env.MONGODB_URI;

app.use(cors())
app.use(express.json())

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

const JWKS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
)

const verifyToken = async (req, res, next) => {
    const authHeader = req?.headers.authorization
    if (!authHeader) {
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }
    const token = authHeader.split(' ')[1]
    if (!token) {
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }
    try {
        const { payload } = await jwtVerify(token, JWKS)
        console.log(payload)
        next()
    } catch (error) {
        return res.status(403).json({
            message: 'Forbidden'
        })
    }
}

async function run() {
    try {
        // await client.connect();

        const db = client.db('52-wanderlust')
        const destinationCollection = db.collection('destination')
        const bookingCollection = db.collection('bookings')

        app.get('/featured', async (req, res) => {
            const result = await destinationCollection.find().limit(4).toArray()
            res.json(result)
        })


        app.get('/destinations', async (req, res) => {
            const result = await destinationCollection.find().toArray()
            res.json(result)
        })

        app.get('/destinations/:id', verifyToken, async (req, res) => {
            const { id } = req.params
            const result = await destinationCollection.findOne({ _id: new ObjectId(id) })
            res.json(result)
        })

        app.post('/destination', async (req, res) => {
            const destinationData = req.body
            console.log(destinationData)
            const result = await destinationCollection.insertOne(destinationData)
            res.json(result)
        })


        app.patch('/destinations/:id', async (req, res) => {
            const { id } = req.params
            const updatedData = req.body
            console.log(updatedData)
            const result = await destinationCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedData }
            )
            res.json(result)
        })


        app.delete('/destinations/:id', async (req, res) => {
            const { id } = req.params
            const result = await destinationCollection.deleteOne({ _id: new ObjectId(id) })
            res.json(result)
        })

        app.get('/bookings/:id', verifyToken, async (req, res) => {
            const { id } = req.params
            console.log(id)
            const result = await bookingCollection.find({ shared: id }).toArray()
            res.json(result)
        })
        app.post('/bookings', verifyToken, async (req, res) => {
            const bookingData = req.body
            const result = await bookingCollection.insertOne(bookingData)
            res.json(result)
        })

        app.delete('/bookings/:bookingId', verifyToken, async (req, res) => {
            const { bookingId } = req.params
            const result = await bookingCollection.deleteOne({ _id: new ObjectId(bookingId) })
            res.json(result)
        })

        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});