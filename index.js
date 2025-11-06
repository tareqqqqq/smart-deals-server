 const express = require('express');
 const cors = require('cors');
 const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
 const app= express();
 const jwt = require('jsonwebtoken');
 const port=process.env.PORT || 3000
 const  admin = require("firebase-admin");

const serviceAccount = require("./firebase-admin-key.json.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


// 
 app.use(cors())
 app.use(express.json())

  const logger=(req, res,next)=>{
    console.log("logged info")
    next()
  }

  const verifyFireBaseToken=async(req,res,next)=>{

console.log('in the verify middlewire', req.headers.authorization);
if(!req.headers.authorization){
    return res.status(401).send({message: 'unauthorized access'})

}
 const token =req.headers.authorization.split(' ')[1]

 if(!token){
    return res.status(401).send({message: 'unauthorized access'})
 }


try{
    const userInfo= await admin.auth().verifyIdToken(token)
    req.token_email=userInfo.email
    console.log('after token validation ', userInfo);
    next()
} catch{
    return res.status(401).send({message: 'unauthorized access'})

}

    
  }

 const uri = "mongodb+srv://smartDBUser:abc@cluster0.e80xsto.mongodb.net/?appName=Cluster0";

 const client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    }
  });

  // t2kDsq8dNdRkY5PY

  app.get('/', (req,res)=>{
    res.send('smart server is running')
 })

  async function run() {
    try {
      // Connect the client to the server	(optional starting in v4.7)
      await client.connect();



      const db = client.db('smart_db');
      const productsCollection = db.collection('products');

      const bidsCollection=db.collection('bids');


      const usersCollection = db.collection('users');
//   jwr related apis 

// 5020a9823a736ae085fa0fce439943a483e15814cbf2c21296da0f0a4743c9a9c96c3079f00774b7052ab9d101315c7f64143c37fb14e4f6c28e7afc49337685

      app.post('/getToken',(req,res)=>{
        
 const token =jwt.sign({
    data: 'foobar'
  }, 'key', { expiresIn: '1h' });
  res.send({token:token})
      })

      app.post('/users', async (req, res) => {
          const newUser = req.body;
          const email = req.body.email;
          const query = { email: email }
          const existingUser = await usersCollection.findOne(query);
          
          if (existingUser) {
              res.send({message: 'user already exits. do not need to insert again'})
          }
          else {
            const result = await usersCollection.insertOne(newUser);
            res.send(result);
             
          }

         
      })

      app.get('/products', async(req,res)=>{

        const email=req.query.email;
        const query={};
        if(email){
            query.seller_email=email
        }
        // const cursor=  productsCollection.find().sort({price_min: 1}).limit(5)
        console.log(query)
        const cursor=  productsCollection.find(query)
      const result= await cursor.toArray();
      res.send(result)
      })

      app.get('/latest-products', async (req, res) => {
        const cursor = productsCollection.find().sort({ created_at: -1 }).limit(6);
        const result = await cursor.toArray();
        res.send(result);
    })

      app.get('/products/:id', async (req, res) => {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) }
        const result = await productsCollection.findOne(query);
        res.send(result);
    })

   




    //   app.post('/products', async (req, res) => {
    //     const newProduct = req.body;
    //     const result = await productsCollection.insertOne(newProduct);
    //     res.send(result);
    //   })

  app.post('/products',async(req,res)=>{
    const newProduct=req.body;
    const result= await productsCollection.insertOne(newProduct)
    res.send(result)
  })


    // app.patch('/products/:id', async (req, res) => {
    //     const id = req.params.id;
    //     const updatedProduct = req.body;
    //     const query = { _id: new ObjectId(id) }
    //     const update = {
    //         $set: {
    //             name: updatedProduct.name,
    //             price: updatedProduct.price
    //         }
    //     }

    //     const result = await productsCollection.updateOne(query, update)
    //     res.send(result)
    // })    

  app.patch('/products/:id',async(req,res)=>{
    const id=req.params.id;
    const updatedProduct=req.body;
    const query={_id: new ObjectId(id)};
    const update={
        $set:{
            name: updatedProduct.name,
            price:updatedProduct.price
        }
       
    }
    const result= await productsCollection.updateOne(update);
        res.send(result)
  })

  app.delete('/products/:id', async(req,res)=>{
    const id = req.params.id;
    const query= { _id:new ObjectId(id) }
    const result= await productsCollection.deleteOne(query)
    res.send(result)
  })

//   bids 

app.get('/bids', logger, verifyFireBaseToken, async(req,res)=>{
    // console.log('headers',req.headers)
    const email=req.query.email;
    const query={};
    if(email){
        if(email !==req.token_email){
            return res.status(403).send({message : 'forbidden access'})
        }
        query.buyer_email=email
    }
    const cursor= bidsCollection.find(query)
    const result= await cursor.toArray()
    res.send(result)
})

app.get('/products/bids/:productId', verifyFireBaseToken, async (req, res) => {
            const productId = req.params.productId;
            const query = { product: productId }
            const cursor = bidsCollection.find(query).sort({ bid_price: -1 })
            const result = await cursor.toArray();
            res.send(result);
        })

app.get('/bids/:id',async(req,res)=>{
    const id=req.params.id;
    const query={_id: new ObjectId(id)};
    const result= await bidsCollection.findOne(query);
    res.send(result)

})

app.post('/bids', async(req,res)=>{
    const newBid=req.body;
    const result= await bidsCollection.insertOne(newBid)
    res.send(result)

})  

app.delete('/bids/:id', async(req,res)=>{
   const id= req.params.id;
   const query={_id: new ObjectId(id)}
   const result= await bidsCollection.deleteOne(query);
   res.send(result)
})




      // Send a ping to confirm a successful connection
      await client.db("admin").command({ ping: 1 });
      console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
      // Ensures that the client will close when you finish/error
    //   await client.close();
    }
  }
  run().catch(console.dir);



 app.listen(port,()=>{
    console.log(`smart server is running on port :${port}`);
})