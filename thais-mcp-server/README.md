# Thaïs MCP Server

Serveur MCP (Model Context Protocol) professionnel pour l'API Thaïs Hotel.

## 🎯 Fonctionnalités

### ✅ Implémentées
- ✅ Vérification des disponibilités avec parsing intelligent de dates
- ✅ Liste des types de chambres
- ✅ Détails d'une chambre spécifique
- ✅ Récupération des tarifs
- ✅ Création d'e-réservations
- ✅ Gestion automatique du token JWT
- ✅ Support du français naturel dans les requêtes

### 🔧 Outils disponibles

1. **`thais_check_availability`** - Vérifier les disponibilités
2. **`thais_list_room_types`** - Lister les types de chambres
3. **`thais_get_room_details`** - Obtenir les détails d'une chambre
4. **`thais_get_rates`** - Récupérer les tarifs
5. **`thais_create_reservation`** - Créer une e-réservation

## 📁 Structure du projet

```
thais-mcp-server/
├── src/
│   ├── index.ts                 # Point d'entrée principal
│   ├── config/
│   │   └── env.ts              # Configuration environnement
│   ├── api/
│   │   ├── client.ts           # Client HTTP Thaïs API
│   │   └── auth.ts             # Gestion authentification JWT
│   ├── tools/
│   │   ├── availability.ts     # Tool: disponibilités
│   │   ├── room-types.ts       # Tool: types de chambres
│   │   ├── room-details.ts     # Tool: détails chambres
│   │   ├── rates.ts            # Tool: tarifs
│   │   └── reservation.ts      # Tool: réservations
│   ├── utils/
│   │   ├── date-parser.ts      # Parser de dates intelligent
│   │   └── logger.ts           # Logger
│   └── types/
│       └── thais.ts            # Types TypeScript pour API Thaïs
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 🚀 Installation

```bash
# Cloner le projet
git clone <votre-repo>
cd thais-mcp-server

# Installer les dépendances
npm install

# Copier le fichier de configuration
cp .env.example .env

# Éditer .env avec vos identifiants
nano .env

# Compiler le projet
npm run build

# Lancer le serveur
npm start
```

## 💡 Utilisation avec Claude

### Exemples de requêtes en français naturel

```
"Y a-t-il des chambres disponibles du 10 au 15 mars pour 2 personnes ?"
"Disponibilité début février pour 4 personnes"
"Chambre du 6 au 12 pour 2 adultes et 1 enfant"
"Montre-moi les types de chambres disponibles"
"Quels sont les détails de la chambre Deluxe ?"
"Quel est le tarif pour une chambre standard ?"
"Réserve une chambre pour moi"
```

## 🔧 Configuration MCP dans Claude Desktop

Ajouter dans `claude_desktop_config.json` :

```json
{
  "mcpServers": {
    "thais": {
      "command": "node",
      "args": ["/chemin/vers/thais-mcp-server/dist/index.js"]
    }
  }
}
```

## 📖 Documentation API

Consultez la documentation complète de l'API Thaïs :
- Collection Postman : https://demo.thais-hotel.com/hub/doc/thais-postman-collection.json
- Documentation webhooks : https://demo.thais-hotel.com/hub/doc/webhook.html

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## 📝 License

MIT