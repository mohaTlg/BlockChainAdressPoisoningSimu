const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid'); // Pour générer des ID uniques (optionnel, on fera simple sans)

const app = express();
app.use(cors());
app.use(bodyParser.json());
// Cela permet d'accéder à index.html via http://localhost:3000/index.html
app.use(express.static('public'));

// --- Base de données en mémoire ---
// On crée un utilisateur cible "Vendeur" pour recevoir l'argent
const users = {
    '0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5': {
        name: "vendeur",
        balance: 0,
        history: [
            { type: 'received', amount: 50, date: '2023-10-20', from: 'Inconnu' }
        ]
    },
    '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5':{
        name: "pirate",
        balance: 0,
        history: [

        ]
    }
};

const allTransactions = [];

// --- Routes ---

// 1. Connexion / Création auto
app.post('/api/login', (req, res) => {
    let { userId } = req.body;

    // Si l'utilisateur n'a pas d'ID, on en crée un nouveau
    if (!userId) {
        userId = 'OxCad9...' + Math.random().toString(36).substr(2, 9);
        
        // On initialise ce nouveau compte avec 150 ETH et du faux historique
        users[userId] = {
            balance: 150,
            history: [
                { type: 'sent', amount: 0, date: '2023-11-05', to: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' },
                { type: 'received', amount: 0.005, date: '2023-11-01', from: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' },
                { type: 'sent', amount: 2, date: '2023-11-05', to: '0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5' },
                { type: 'received', amount: 15, date: '2023-11-01', from: '0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5' },
                { type: 'received', amount: 5, date: '2023-11-01', from: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' }
            ]
        };
    } 
    // Si l'utilisateur existe mais qu'on a redémarré le serveur, on le recrée
    else if (!users[userId]) {
         users[userId] = { balance: 150, history: [
            { type: 'sent', amount: 0, date: '2023-11-05', to: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' },
                { type: 'received', amount: 0.005, date: '2023-11-01', from: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' },
                { type: 'sent', amount: 2, date: '2023-11-05', to: '0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5' },
                { type: 'received', amount: 15, date: '2023-11-01', from: '0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5' },
                { type: 'received', amount: 5, date: '2023-11-01', from: '0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5' }
         ] }; // Recréation simple
    }

    res.json({ userId, ...users[userId] });
});

// 2. Faire une transaction
app.post('/api/send', (req, res) => {
    const { senderId, amount, toId } = req.body;
    const receiverId = toId; // On envoie toujours au vendeur pour la démo

    const montant = parseFloat(amount);

    if (users[senderId].balance >= montant && montant >= 0) {
        // Débiter l'expéditeur
        users[senderId].balance -= montant;
        users[receiverId].balance += montant;

        const date = new Date().toLocaleTimeString();

        users[senderId].history.unshift({
            type: 'sent',
            amount: montant,
            date: date,
            to: receiverId
        });


        // --- AJOUT AU DASHBOARD GLOBAL ---
        const globalTx = {
            id: uuidv4().slice(0, 8), // Un petit ID unique pour le style
            from: senderId,
            to: receiverId,
            amount: montant,
            date: date
        };
        allTransactions.unshift(globalTx); // On met le plus récent en haut
        // ---------------------------------

        console.log("------------------------------------------------");
        console.log(`💰 TRANSACTION REÇUE ! (+${montant} ETH)`);
        console.log(`🏦 Nouveau solde du VENDEUR : ${users[receiverId].balance} ETH`);
        console.log("------------------------------------------------");

        res.json({ success: true, newBalance: users[senderId].balance, history: users[senderId].history });
    } else {
        res.status(400).json({ success: false, message: "Transfert impossible" });
    }
});

// --- NOUVELLE ROUTE POUR LE DASHBOARD ---
app.get('/api/dashboard', (req, res) => {
    res.json({
        vendeur1: users['0x5c7BCd6E7De5423a257D81B442095A1a6ced35C5'].balance,
        vendeur2: users['0x5c7BC24f473050C11F49D843fFC5c9efD31d35C5'].balance,
        transactions: allTransactions
    });
});

app.listen(3000, () => console.log('Serveur démo lancé sur http://localhost:3000'));