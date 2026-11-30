# Scenario Tile

`custom:scenario-tile` est une carte Lovelace réutilisable pour Home Assistant. Elle reprend le format compact des tuiles natives tout en permettant de personnaliser précisément le libellé, les couleurs, les portions de texte mises en évidence et les conditions de désactivation.

[![Ouvrir ce dépôt dans la Marketplace Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=apr005&repository=scenario-tile&category=plugin)

## Fonctionnalités

- rendu HTML et CSS isolé avec Lit ;
- accès aux entités et à leurs états via `hass` ;
- actions Lovelace natives : `toggle`, `perform-action`, `more-info`, navigation, etc. ;
- actions simples, appui long et double appui ;
- libellé fixe ou provenant d'un attribut d'entité ;
- portions du libellé colorées sans interpréter de HTML ;
- couleurs personnalisables pour l'icône, le texte, le fond et la bordure ;
- désactivation statique ou conditionnelle sans masquer la carte ;
- prise en charge automatique des états actif, indisponible et inconnu ;
- compatibilité avec les conditions de visibilité natives de Lovelace.

## Installation avec la Marketplace

1. Ouvrir **Paramètres → Marketplace** dans Home Assistant.
2. Sélectionner **Ajouter depuis un lien**.
3. Saisir `https://github.com/apr005/scenario-tile`.
4. Choisir le type **Dashboard** si Home Assistant le demande.
5. Installer la carte, puis recharger complètement le navigateur.

La Marketplace installe le module dans `www/community/scenario-tile/` et ajoute sa ressource Lovelace automatiquement lorsque les ressources sont gérées par l'interface.

## Installation manuelle

Copier `dist/scenario-tile.js` vers :

```text
/config/www/scenario-tile/scenario-tile.js
```

Ajouter ensuite cette ressource Lovelace de type `module` :

```text
/local/scenario-tile/scenario-tile.js
```

## Configuration minimale

```yaml
type: custom:scenario-tile
entity: script.bonne_nuit
name: Bonne nuit
tap_action:
  action: perform-action
  perform_action: script.bonne_nuit
```

## Propriétés

| Propriété | Type | Valeur par défaut | Description |
| --- | --- | --- | --- |
| `entity` | chaîne | obligatoire | Entité affichée et utilisée pour déterminer l'état de la carte. |
| `name` | chaîne | nom convivial de l'entité | Libellé de la carte. |
| `name_attribute` | chaîne | aucune | Utilise cet attribut de `entity` comme libellé dynamique. Il est prioritaire sur `name`. |
| `icon` | chaîne | icône de l'entité | Icône Material Design, par exemple `mdi:vacuum`. |
| `icon_color` | couleur CSS | couleur calculée selon l'état | Couleur de l'icône et du cercle translucide placé derrière elle. |
| `text_color` | couleur CSS | `var(--primary-text-color)` | Couleur du libellé hors portions définies dans `highlights`. |
| `background_color` | couleur CSS | fond natif de `ha-card` | Couleur du fond. |
| `background_opacity` | nombre ou pourcentage | `100%` | Opacité du fond uniquement, entre 0 et 100. Nécessite `background_color`. |
| `border_color` | couleur CSS | aucune bordure | Ajoute une bordure pleine de 1 px avec la couleur indiquée. |
| `active_state` | chaîne ou liste | calcul automatique | État ou états considérés comme actifs. |
| `disable` | booléen ou condition | `false` | Désactive visuellement la carte et bloque ses actions sans la masquer. |
| `highlights` | liste | liste vide | Portions du libellé auxquelles appliquer une couleur différente. |
| `tap_action` | action Lovelace | aucune | Action exécutée lors d'un appui simple. |
| `hold_action` | action Lovelace | aucune | Action exécutée après un appui maintenu pendant 500 ms. |
| `double_tap_action` | action Lovelace | aucune | Action exécutée lors d'un double appui. |
| `visibility` | conditions Lovelace | toujours visible | Conditions de visibilité gérées nativement par Home Assistant. |
| `grid_options` | objet Lovelace | 12 colonnes × 1 ligne | Dimensions dans une vue Sections. |

Les propriétés de couleur acceptent toute couleur CSS valide : `#ef4444`, `rgb(239 68 68)`, `var(--error-color)`, etc. Les valeurs hexadécimales doivent être placées entre guillemets en YAML.

## Couleurs et opacité du fond

```yaml
type: custom:scenario-tile
entity: vacuum.pamela
name: Interrompre le nettoyage
icon: mdi:stop-circle-outline
icon_color: "var(--error-color)"
text_color: "var(--error-color)"
background_color: "var(--error-color)"
background_opacity: 10%
border_color: "rgba(220, 38, 38, 0.3)"
```

`background_opacity` ne modifie pas l'opacité du texte, de l'icône ou de la bordure. Les valeurs numériques sont interprétées comme des pourcentages et automatiquement limitées entre 0 et 100.

## Désactivation

Pour désactiver manuellement une carte :

```yaml
disable: true
```

> Ne pas utiliser `disabled: true`. `disabled` est une clé réservée par Lovelace et Home Assistant masque alors entièrement la carte avant que `scenario-tile` puisse la rendre.

Pour la désactiver selon l'état d'une entité :

```yaml
disable:
  entity: binary_sensor.pamela_en_action
  state: "on"
```

La condition peut également tester plusieurs états, exclure des états ou lire un attribut :

```yaml
disable:
  entity: sensor.maison
  attribute: mode
  state:
    - absent
    - vacances
```

```yaml
disable:
  entity: binary_sensor.autorisation
  state_not: "on"
```

Si `entity` est omise dans la condition, la carte teste sa propre entité.

## Portions de libellé colorées

```yaml
type: custom:scenario-tile
entity: script.fermer_volets
name: Fermer les volets (sauf arènes)
highlights:
  - text: "(sauf arènes)"
    color: "var(--error-color)"
```

Chaque occurrence exacte est colorée, quel que soit son emplacement dans le libellé. Plusieurs règles peuvent être combinées :

```yaml
highlights:
  - text: TEST
    color: red
  - text: XXXX
    color: orange
```

Une portion dynamique peut provenir d'un attribut :

```yaml
name_attribute: scenario_label
highlights:
  - attribute: scenario_highlight
    color: "var(--error-color)"
```

Pour lire l'attribut d'une autre entité, ajouter `entity` à la règle de highlight.

## Actions

La carte transmet les actions à Home Assistant par l'événement Lovelace natif `hass-action`.

```yaml
tap_action:
  action: toggle
```

```yaml
tap_action:
  action: perform-action
  perform_action: vacuum.return_to_base
  target:
    entity_id: vacuum.pamela
  data: {}
```

```yaml
hold_action:
  action: more-info
double_tap_action:
  action: toggle
```

## Visibilité

Les conditions de visibilité restent celles de Lovelace et sont évaluées par Home Assistant :

```yaml
visibility:
  - condition: state
    entity: binary_sensor.pamela_en_action
    state_not: "on"
```

La visibilité masque une carte. `disable`, au contraire, la laisse en place mais empêche toute action.

## Gestion des états

- Une entité absente ou dans l'état `unavailable` désactive automatiquement la carte.
- L'état `unknown` désactive automatiquement la carte, sauf pour les domaines `button` et `input_button`, qui restent utilisables avant leur premier déclenchement.
- Une carte désactivée reste visible avec une opacité réduite et ne déclenche aucune action.
- Par défaut, `closed`, `disarmed`, `idle`, `locked`, `not_home`, `off`, `paused` et `standby` sont considérés comme inactifs. Les autres états sont actifs.
- `active_state` permet de remplacer cette détection automatique.

```yaml
active_state:
  - cleaning
  - returning
```

## Développement

```bash
npm install
npm test
npm run build
```

Le fichier distribuable est généré dans `dist/scenario-tile.js`. Lit et ses dépendances sont regroupés dans ce fichier unique.

## Licence

MIT

