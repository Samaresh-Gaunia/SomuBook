const Client = require("../models/Client");
const Challan = require("../models/Challan");

const createClient = async (req, res) => {
  try {

    console.log('Authenticated user:', req.user);
    const userId = req.user._id;
    
    const { name, mobile, email, address, gstin } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: "Client name is required"
      });
    }

    const client = await Client.create({
      user: req.user._id,
      name: String(name).trim(),
      mobile,
      email,
      address,
      gstin
    });

    return res.status(201).json({
      success: true,
      message: "Client created successfully",
      client
    });
  } catch (error) {
    console.error("Create client error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create client"
    });
  }
};

const getClients = async (req, res) => {
  try {
    const clients = await Client.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    return res.json({
      success: true,
      clients
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Could not fetch clients"
    });
  }
};

const getClientById = async (req, res) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    return res.json({
      success: true,
      client
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid client ID"
    });
  }
};

const updateClient = async (req, res) => {
  try {
    const allowed = ["name", "mobile", "email", "address", "gstin"];
    const updates = {};

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const client = await Client.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    return res.json({
      success: true,
      message: "Client updated",
      client
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Could not update client"
    });
  }
};

const deleteClient = async (req, res) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found"
      });
    }

    const hasChallans = await Challan.exists({
      client: client._id,
      user: req.user._id
    });

    if (hasChallans) {
      return res.status(400).json({
        success: false,
        message: "This client has challans and cannot be deleted"
      });
    }

    await client.deleteOne();

    return res.json({
      success: true,
      message: "Client deleted"
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Could not delete client"
    });
  }
};

module.exports = {
  createClient,
  getClients,
  getClientById,
  updateClient,
  deleteClient
};