import { useState } from "react";

const sections = [
  { id: "overview",          title: "Огляд Архітектури",   icon: "◈", color: "#00FFB2" },
  { id: "key-model",         title: "Dual-Key Model",       icon: "⬡", color: "#FF6B35" },
  { id: "move-aa",           title: "Move AA Layer",         icon: "◎", color: "#7C3AED" },
  { id: "agent-module",      title: "Agent Module",          icon: "◆", color: "#0EA5E9" },
  { id: "swap-liquidity",    title: "Cedex + Swap Layer",    icon: "⟳", color: "#F59E0B" },
  { id: "multichain",        title: "Multi-chain: Sui",      icon: "⬢", color: "#06B6D4" },
  { id: "project-structure", title: "Структура Проекту",    icon: "▦", color: "#EC4899" },
  { id: "security",          title: "Безпека & TEE",         icon: "⬟", color: "#10B981" },
  { id: "marketplace",       title: "Agent Marketplace",     icon: "◉", color: "#8B5CF6" },
];

const content = {
  overview: {
    title: "Загальна Архітектура — Cedra (Move VM) + Sui",
    blocks: [
      {
        type: "callout", color: "#FF6B35", label: "КРИТИЧНА РІЗНИЦЯ ВІД EVM",
        text: "Cedra — Move-блокчейн (Aptos-форк). Тут НЕ МА ERC-4337, Solidity, viem, wagmi. Все будується на Move VM, BCS-серіалізації, AbstractionAuthenticator та нативних Sponsored Transactions. Sui — перший мульти-чейн, теж Move, але інша об'єктна модель (Sui Move vs Aptos Move).",
      },
      {
        type: "diagram", title: "Шари системи",
        items: [
          { layer: "L1 — Wallet Core (Rust)", color: "#00FFB2", desc: "Ed25519/Secp256k1 ключі (Move стандарт). BCS-серіалізація транзакцій для Cedra та Sui. HD derivation. WASM + UniFFI. Приватні ключі НІКОЛИ не покидають цей шар." },
          { layer: "L2 — Move AA Layer (Cedra)", color: "#7C3AED", desc: "AbstractionAuthenticator замість ERC-4337. Кастомна authenticate() у Move — CedraVM викликає її перед кожною tx агента. PermissionedSigner для делегування. Sponsored Transactions — газ платить гаманець." },
          { layer: "L3 — Agent Module", color: "#0EA5E9", desc: "Ізольований Resource Account з власним балансом. Session Key від агента з TEE, зареєстрований через AA. Spending caps enforced у Move module. Автономні транзакції через Cedra FullNode RPC." },
          { layer: "L4 — Swap Layer (Cedex + Bridge)", color: "#F59E0B", desc: "Primary: Cedex DEX (нативний Move AMM на Cedra) — прямий виклик контракту. Cross-chain Sui: Wormhole/Portal Bridge для переносу активів. Sui DEX інтеграція (Cetus, DeepBook) через Sui TypeScript SDK." },
          { layer: "L5 — Frontend (React + RN)", color: "#EC4899", desc: "cedra-wallet-adapter + @mysten/dapp-kit для Sui. Dashboard: баланси Cedra+Sui, агенти, ліміти. Marketplace для купівлі/оренди агентів. Chain switcher між Cedra та Sui." },
        ],
      },
      { type: "note", text: "Move VM принципово безпечніша за EVM: resource-oriented programming гарантує що токени не можуть бути скопійовані або загублені на рівні мови. Компілятор Move сам виловлює цілий клас вразливостей — reentrancy, overflow, double-spend неможливі by design." },
    ],
  },

  "key-model": {
    title: "Dual-Key Architecture для Move",
    blocks: [
      {
        type: "comparison", title: "Два типи ключів",
        left: {
          label: "Owner Key", color: "#00FFB2",
          points: [
            "Ed25519 або Secp256k1 keypair",
            "Генерується у Wallet Core (Rust)",
            "Secure Enclave (iOS) / Android Keystore",
            "Контролює основний Cedra-акаунт",
            "Підписує: реєстрацію агентів, зміну лімітів, вивід",
            "Реєструє agent_key через AA",
            "НІКОЛИ не передається агенту або сервісу",
          ],
        },
        right: {
          label: "Agent Session Key", color: "#FF6B35",
          points: [
            "Ed25519, генерується агентом у TEE",
            "Реєструється: add_dispatchable_authentication_function",
            "PermissionedSigner: scope-limited делегування",
            "Spending cap: max N токенів за tx / день",
            "Allowlist: тільки Cedex + Wormhole контракти",
            "TTL: автоматичний expiry через Move module",
            "Відкликається Owner Key в будь-який момент",
          ],
        },
      },
      {
        type: "flow", title: "Процес підключення агента (Move-нативний флоу)",
        steps: [
          "Користувач купує/орендує агента на Marketplace (оплата в CED або USDC)",
          "Агент генерує Ed25519 keypair у TEE (Intel SGX / AWS Nitro)",
          "Агент публікує публічний ключ + TEE attestation report",
          "Гаманець верифікує attestation → показує параметри користувачу",
          "Користувач підписує Owner Key → account_abstraction::add_dispatchable_authentication_function",
          "agent_registry.move реєструє session key з лімітами on-chain",
          "Агент отримує PermissionedSigner і може діяти автономно",
          "Кожна tx агента валідується authenticate() функцією on-chain",
        ],
      },
      { type: "warning", text: "Ключова перевага Move AA над ERC-4337: не потрібен окремий bundler/mempool. Агент просто відправляє стандартну транзакцію з AbstractionAuthenticator — CedraVM самостійно викликає твою authenticate() Move-функцію перед виконанням. Менше інфраструктури = менше векторів атаки." },
    ],
  },

  "move-aa": {
    title: "Move Account Abstraction Layer",
    blocks: [
      {
        type: "tech-grid", title: "Move-нативні інструменти (замість ERC-4337)",
        items: [
          { name: "AbstractionAuthenticator", status: "Core AA", color: "#7C3AED", desc: "Кастомний аутентифікатор замість native Rust-based. Пишеш authenticate(account, auth_data): signer у Move — CedraVM викликає її перед кожною tx агента. Повна гнучкість логіки валідації." },
          { name: "PermissionedSigner", status: "Delegation", color: "#0EA5E9", desc: "Granular контроль делегування. Owner дає агенту signer з обмеженнями: тільки певні entry functions, тільки певні модулі, max value per call. Компілятор Move enforce-ить статично." },
          { name: "Sponsored Transactions", status: "Gas UX", color: "#10B981", desc: "Агент не потребує CED для газу. Гаманець або Gas Station спонсорує fee_payer для агентських транзакцій. Критично для UX: агент запускається з нульовим балансом і одразу торгує." },
          { name: "Resource Accounts", status: "Sub-accounts", color: "#FF6B35", desc: "Move-нативний аналог смарт-контрактних суб-акаунтів. Resource Account для кожного агента — окрема адреса, власний баланс, керується Move кодом. Детермінована адреса через CREATE2-аналог." },
          { name: "Dynamic Script Composer", status: "Multi-call", color: "#F59E0B", desc: "TypeScript SDK будує multi-call транзакції без Move scripts. Агент в одній tx: перевірити баланс → запросити quote в Cedex → виконати своп. Атомарно і без зайвих roundtrips." },
          { name: "Block-STM Parallel", status: "Performance", color: "#EC4899", desc: "Кілька агентів відправляють транзакції одночасно — Block-STM паралельно виконує non-overlapping операції. Масштабування без черг навіть при сотнях активних агентів." },
        ],
      },
      {
        type: "code-block", title: "agent_wallet.move — ключові структури",
        code: `module agent_wallet::agent_wallet {
    use cedra_framework::account_abstraction;
    use cedra_framework::permissioned_signer;
    use cedra_std::smart_table::SmartTable;

    // Реєстр дозволених агентів для акаунту
    struct AgentRegistry has key {
        agents: SmartTable<address, AgentConfig>,
    }

    struct AgentConfig has store {
        agent_public_key: vector<u8>,     // pubkey з TEE
        spending_cap_per_tx: u64,          // Max токенів за транзакцію
        daily_spending_cap: u64,           // Денний ліміт
        daily_spent: u64,                  // Вже витрачено сьогодні
        allowed_modules: vector<address>,  // Тільки Cedex + Wormhole
        session_expiry: u64,               // Unix timestamp
        tee_attestation: vector<u8>,       // Доказ TEE
        last_reset_day: u64,               // Для daily cap reset
    }

    // Authenticate: викликається CedraVM перед кожною tx агента
    public fun authenticate(
        account: signer,
        auth_data: account_abstraction::AbstractionAuthData,
    ): signer {
        let addr = signer::address_of(&account);
        let registry = borrow_global_mut<AgentRegistry>(addr);

        let agent_addr = extract_agent_address(&auth_data);
        let config = smart_table::borrow_mut(
            &mut registry.agents, agent_addr
        );

        // Валідація session expiry
        assert!(
            timestamp::now_seconds() < config.session_expiry,
            ESESSION_EXPIRED
        );

        // Валідація підпису агента
        verify_agent_signature(config.agent_public_key, &auth_data);

        // Повертаємо PermissionedSigner з обмеженнями
        permissioned_signer::signer_from_permissioned_handle(
            create_limited_handle(account, config)
        )
    }
}`,
      },
    ],
  },

  "agent-module": {
    title: "Agent Module — Ізольований Баланс та Транзакції",
    blocks: [
      {
        type: "balance-model", title: "Модель балансу агента на Cedra",
        items: [
          { label: "Resource Account (Sub-account)", icon: "◎", color: "#0EA5E9", desc: "Кожен агент = окремий Resource Account на Cedra. Детермінована адреса (seed від Owner addr + agent_id). Власний баланс CED, USDC та FA токенів. Видно on-chain через Cedrascan." },
          { label: "Funding від власника", icon: "↓", color: "#00FFB2", desc: "Користувач переводить FA на адресу Resource Account агента. Агент НЕ може вивести кошти за межі allowlist-модулів. Вивід — тільки через Owner Key або закінчення сесії." },
          { label: "Autonomous Cedex Swaps", icon: "⟳", color: "#F59E0B", desc: "Агент формує tx до cedex::router::swap_exact_input(). Підписує Agent Session Key. AbstractionAuthenticator валідує + SpendingLimit перевіряє cap. Своп виконується атомарно." },
          { label: "Built-in Indexer Events", icon: "▦", color: "#EC4899", desc: "Cedra має нативний on-chain indexer. Всі події агента (swaps, transfers) індексуються автоматично. Frontend підписується на events через Cedra API — real-time updates без кастомного indexer." },
        ],
      },
      {
        type: "flow", title: "Флоу виконання свопу агентом через Cedex",
        steps: [
          "Агент отримує сигнал (власна AI логіка / стратегія)",
          "GET /v1/view → cedex::router::get_amount_out(token_in, token_out, amount)",
          "Агент перевіряє: вихідний токен у allowlist? amount <= spending_cap?",
          "Формує транзакцію: entry function cedex::router::swap_exact_input",
          "Підписує AbstractionAuthenticator (agent session key + auth_data)",
          "Відправляє до Cedra FullNode RPC: POST /v1/transactions",
          "CedraVM: authenticate() → перевіряє ліміти → виконує своп атомарно",
          "Event емітується → Built-in Indexer → Frontend отримує real-time update",
        ],
      },
    ],
  },

  "swap-liquidity": {
    title: "Cedex DEX + Swap Layer",
    blocks: [
      {
        type: "providers", title: "Ліквідність та swap провайдери",
        items: [
          {
            name: "Cedex", type: "Native Move AMM — Cedra", color: "#00FFB2", chains: "Cedra (primary)",
            features: [
              "Нативний DEX на Cedra — Move контракти",
              "Прямий виклик cedex::router::swap_* без middleware",
              "Мінімальна затримка — все в межах одного чейну",
              "Ліквідність зростає з екосистемою",
              "Events через built-in Cedra indexer",
              "AMM (concentrated liquidity, Uniswap v3-like)",
            ],
            verdict: "PRIMARY — всі Cedra-нативні свопи тільки через Cedex",
          },
          {
            name: "Wormhole / Portal Bridge", type: "Cross-chain Bridge", color: "#06B6D4", chains: "Cedra ↔ Sui ↔ ETH ↔ SOL",
            features: [
              "Підтримує Aptos-форки (Cedra сумісний за архітектурою)",
              "Aptos ↔ Sui bridge через Portal вже працює",
              "Native USDC через Circle CCTP (Cedra + Sui)",
              "Wormhole SDK для TypeScript інтеграції",
              "Потрібна верифікація Cedra chain ID у Wormhole registry",
            ],
            verdict: "BRIDGE — перенос активів між Cedra та Sui",
          },
          {
            name: "Cetus / DeepBook", type: "Sui DEX", color: "#8B5CF6", chains: "Sui (після bridge)",
            features: [
              "Cetus: найбільший DEX на Sui, concentrated liquidity",
              "DeepBook: нативний Sui orderbook protocol",
              "Turbos Finance: Uniswap v3-like на Sui",
              "Інтеграція через @mysten/sui TypeScript SDK",
              "Programmable Transaction Blocks (PTB) для multi-step",
            ],
            verdict: "SUI-SWAPS — операції на Sui після бриджу",
          },
        ],
      },
      {
        type: "liquidity-sources", title: "Де знаходиться ліквідність",
        categories: [
          { name: "Cedra (нативна)", color: "#00FFB2", sources: ["Cedex AMM пули (CED/USDC, CED/USDT)", "CED — нативний gas токен", "FA (Fungible Assets) стандарт Move", "Зростаюча молода екосистема"] },
          { name: "Sui (через bridge)", color: "#06B6D4", sources: ["Cetus Protocol — глибока ліквідність", "DeepBook — native orderbook", "Turbos Finance — concentrated liquidity", "SUI/USDC, SUI/ETH пули"] },
          { name: "Cross-chain активи", color: "#F59E0B", sources: ["USDC native (Circle CCTP) — Cedra + Sui", "Wormhole-wrapped ETH на Cedra", "wSOL через Portal Bridge", "Майбутні мости до EVM L2"] },
        ],
      },
      { type: "recommendation", title: "Swap Strategy для агентів", text: "Агент перевіряє ліквідність Cedex → якщо slippage прийнятний, виконує своп нативно на Cedra. Для cross-chain: бриджує через Wormhole до Sui → виконує своп на Cetus/DeepBook → або залишає активи на Sui, або бриджує назад. Вся логіка маршрутизації в agent-sdk/swap-router.ts, агент отримує готовий quote і просто підписує." },
    ],
  },

  multichain: {
    title: "Multi-chain Phase 1: Cedra + Sui",
    blocks: [
      {
        type: "callout", color: "#06B6D4", label: "MOVE ECOSYSTEM ADVANTAGE",
        text: "І Cedra, і Sui — Move-блокчейни. Спільна філософія resource-oriented programming, схожі концепції безпеки, BCS серіалізація. Але різні варіанти мови: Cedra = Aptos Move (акаунти + ресурси), Sui = Sui Move (об'єктна модель). Wallet Core (Rust) обробляє обидва нативно через окремі chain modules.",
      },
      {
        type: "comparison", title: "Cedra vs Sui — технічні відмінності для wallet",
        left: {
          label: "Cedra (Aptos Move)", color: "#00FFB2",
          points: [
            "Account-based модель (як Aptos)",
            "Resources прив'язані до акаунту",
            "Ed25519 + Secp256k1",
            "BCS серіалізація транзакцій",
            "AbstractionAuthenticator для AA",
            "SequenceNumber для ordering",
            "FA (Fungible Asset) стандарт токенів",
            "Sponsored Transactions нативно",
          ],
        },
        right: {
          label: "Sui Move", color: "#06B6D4",
          points: [
            "Object-based модель (унікальна для Sui)",
            "Objects мають owners (не акаунти)",
            "Ed25519 + Secp256k1 + zkLogin",
            "BCS серіалізація (спільне!)",
            "Власна AA + zkLogin",
            "Digest-based ordering (не SequenceNumber)",
            "Coin + Object стандарти токенів",
            "Programmable Transaction Blocks (PTB)",
          ],
        },
      },
      {
        type: "tech-grid", title: "Технічний стек для Sui інтеграції",
        items: [
          { name: "@mysten/sui", status: "Official SDK", color: "#06B6D4", desc: "Офіційний Sui TypeScript SDK. Transaction building, signing, submission. Підтримує PTB — аналог multi-call. Додається поруч з @cedra-labs/ts-sdk в agent-sdk." },
          { name: "@mysten/dapp-kit", status: "Frontend", color: "#7C3AED", desc: "React hooks для Sui: useCurrentAccount, useSignTransaction, useSuiClientQuery. Аналог cedra-wallet-adapter. Обидва адаптери живуть паралельно у frontend/providers." },
          { name: "Sui у Wallet Core", status: "Rust", color: "#00FFB2", desc: "Додати packages/wallet-core/src/chains/sui/ модуль. Ed25519 підпис той самий. BCS серіалізація спільна. Різниця: Sui має SuiTransaction vs Cedra RawTransaction структура." },
          { name: "Wormhole SDK", status: "Bridge Layer", color: "#F59E0B", desc: "@wormhole-foundation/sdk підтримує Aptos та Sui. Для Cedra: Aptos-сумісна архітектура, але потрібна верифікація chain ID у Wormhole registry. Може знадобитись кастомна chain config." },
        ],
      },
      {
        type: "flow", title: "Cross-chain флоу агента: Cedra → Sui → (опційно назад)",
        steps: [
          "Агент визначає кращу ціну/можливість на Sui (quote від Cetus API)",
          "Формує Wormhole transfer TX на Cedra: bridge USDC до Sui адреси",
          "Circle CCTP або Wormhole виконує bridge (хвилини або секунди з CCTP)",
          "На Sui: агент підписує Programmable Transaction Block (PTB)",
          "PTB крок 1: swap USDC → target_token на Cetus",
          "PTB крок 2: або hold на Sui, або initiates bridge back to Cedra",
          "Events на обох чейнах → Frontend показує consolidated баланс",
        ],
      },
      { type: "note", text: "Важливо: агентський session key на Cedra ≠ session key на Sui. При підключенні агента генеруються два окремих keypairs у TEE. Обидва реєструються одним UI-флоу, але зберігаються і верифікуються незалежно. Owner Key контролює обидва через Wallet Core." },
    ],
  },

  "project-structure": {
    title: "Структура Проекту — Move-Native Stack",
    blocks: [
      {
        type: "tree", title: "Монорепо структура",
        tree: `ai-agent-wallet/
├── packages/
│   ├── wallet-core/                   # Rust
│   │   ├── src/
│   │   │   ├── keystore/              # HD derivation (BIP39/BIP44)
│   │   │   ├── crypto/                # Ed25519, Secp256k1
│   │   │   ├── chains/
│   │   │   │   ├── cedra/             # Cedra tx building
│   │   │   │   │   ├── transaction.rs
│   │   │   │   │   ├── authenticator.rs  # AbstractionAuthenticator
│   │   │   │   │   └── types.rs
│   │   │   │   └── sui/               # Sui tx building
│   │   │   │       ├── transaction.rs
│   │   │   │       ├── ptb.rs         # Programmable Tx Blocks
│   │   │   │       └── types.rs
│   │   │   └── agent/
│   │   │       └── session_key.rs     # Session key generation
│   │   ├── wasm/                      # wasm-bindgen bindings
│   │   └── uniffi/                    # iOS/Android bindings
│   │
│   ├── move-contracts/                # Move (Cedra)
│   │   ├── sources/
│   │   │   ├── agent_wallet.move      # AbstractionAuthenticator
│   │   │   ├── agent_registry.move    # Реєстрація + TEE verify
│   │   │   ├── spending_limits.move   # Caps enforcement
│   │   │   ├── cedex_router.move      # Cedex swap wrapper
│   │   │   └── bridge_router.move     # Wormhole bridge calls
│   │   ├── tests/
│   │   └── Move.toml
│   │
│   ├── agent-sdk/                     # TypeScript
│   │   ├── src/
│   │   │   ├── cedra/
│   │   │   │   ├── session-key.ts
│   │   │   │   ├── cedex.ts           # Cedex swap calls
│   │   │   │   └── sponsored-tx.ts    # Gas sponsorship
│   │   │   ├── sui/
│   │   │   │   ├── session-key.ts
│   │   │   │   ├── cetus.ts           # Cetus swap
│   │   │   │   └── ptb-builder.ts     # PTB construction
│   │   │   ├── bridge/
│   │   │   │   └── wormhole.ts        # Cedra <-> Sui
│   │   │   ├── swap-router.ts         # Quote compare + routing
│   │   │   └── types/
│   │   └── package.json
│   │
│   ├── web/                           # React + TypeScript
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   │   ├── Dashboard/         # Баланси Cedra + Sui
│   │   │   │   ├── Agents/            # Агенти + ліміти
│   │   │   │   ├── Marketplace/       # Купити/орендувати
│   │   │   │   └── Activity/          # Tx history обох чейнів
│   │   │   ├── providers/
│   │   │   │   ├── CedraProvider.tsx  # cedra-wallet-adapter
│   │   │   │   └── SuiProvider.tsx    # @mysten/dapp-kit
│   │   │   └── hooks/
│   │   └── package.json
│   │
│   └── mobile/                        # React Native
│       └── src/
│           ├── cedra/                 # UniFFI Cedra bindings
│           └── sui/                   # UniFFI Sui bindings
│
├── services/
│   ├── gas-station/                   # Sponsored Transactions
│   │   └── src/                       # fee_payer для агентів
│   └── marketplace-api/
│       └── src/
│           ├── agents/
│           ├── pricing/
│           └── tee-verification/      # Intel DCAP / AWS Nitro
│
└── infra/
    ├── cedra-node/                    # Full node
    └── docker-compose.yml`,
      },
      {
        type: "tech-stack", title: "Технологічний стек",
        items: [
          { category: "Wallet Core", techs: ["Rust", "wasm-bindgen", "UniFFI", "BCS (Move серіалізація)", "ed25519-dalek"] },
          { category: "Cedra Contracts", techs: ["Move (Aptos variant)", "Cedra CLI", "cedra_framework::account_abstraction", "cedra_framework::permissioned_signer"] },
          { category: "Agent SDK (Cedra)", techs: ["TypeScript", "@cedra-labs/ts-sdk", "cedra-wallet-adapter", "Cedra FullNode RPC"] },
          { category: "Agent SDK (Sui)", techs: ["TypeScript", "@mysten/sui", "@mysten/dapp-kit", "Cetus SDK", "Wormhole SDK"] },
          { category: "Frontend", techs: ["React 19", "TypeScript", "TanStack Query", "cedra-wallet-adapter", "@mysten/dapp-kit"] },
          { category: "Infrastructure", techs: ["Cedra FullNode", "Cedra built-in Indexer", "Gas Station service", "TEE: Intel SGX / AWS Nitro"] },
        ],
      },
    ],
  },

  security: {
    title: "Безпека та TEE — Move-специфічні гарантії",
    blocks: [
      {
        type: "callout", color: "#10B981", label: "MOVE RESOURCE SAFETY",
        text: "Move гарантує на рівні компілятора: ресурси (токени) не можуть бути скопійовані (no copy), загублені (no drop без explicit destroy), або передані без явного дозволу. Це усуває reentrancy, overflow, double-spend — цілий клас Solidity вразливостей неможливий by design.",
      },
      {
        type: "security-layers", title: "Рівні захисту",
        items: [
          { level: "L1 — Wallet Core Key Isolation (Rust)", color: "#00FFB2", measures: ["Приватні ключі тільки у Wallet Core + Secure Enclave", "WASM/UniFFI: тільки підписані bytes, ніколи raw key", "Ed25519 — стандарт Move екосистеми, безпечніший за ECDSA", "Окремі HD paths: Cedra m/44'/637' та Sui m/44'/784'"] },
          { level: "L2 — TEE для Agent Key", color: "#FF6B35", measures: ["Agent Key генерується у TEE (Intel SGX / AWS Nitro)", "Remote Attestation — доказ що код у TEE", "LLM prompts ізольовані від підписувального модуля", "Провайдер агента не має доступу до Agent Key"] },
          { level: "L3 — Move On-chain Limits", color: "#7C3AED", measures: ["spending_limits.move: cap enforced at VM level", "allowlist: тільки Cedex + Wormhole контракти", "session_expiry: CedraVM відхиляє expired session", "Move resource safety: агент не загубить токени by design"] },
          { level: "L4 — Monitoring & Emergency", color: "#0EA5E9", measures: ["Cedra built-in indexer: real-time events агента", "Emergency: Owner підписує revoke_agent_session() за 1 клік", "Аномалії: нетипові patterns → push notification", "Всі дії агента видимі on-chain через Cedrascan"] },
        ],
      },
      { type: "note", text: "TEE Attestation flow: Агент генерує keypair у TEE → підписує attestation quote → marketplace-api верифікує через Intel DCAP або AWS Nitro SDK → зберігає verified_attestation → гаманець отримує при підключенні → agent_registry.move верифікує on-chain перед реєстрацією session key." },
    ],
  },

  marketplace: {
    title: "Agent Marketplace — Move-Native Integration",
    blocks: [
      {
        type: "marketplace-model", title: "Бізнес-модель маркетплейсу",
        items: [
          { model: "Купівля (Purchase)", color: "#00FFB2", icon: "◈", desc: "Одноразова оплата в CED або USDC → постійний доступ. Move FA token або NFT як ліцензія. Прив'язаний до Owner address on-chain." },
          { model: "Оренда (Subscription)", color: "#FF6B35", icon: "⟳", desc: "Щомісячна оплата в CED. Move module auto-revoke session key по закінченню. Або стримінг через DeFi streaming protocol." },
          { model: "Revenue Share", color: "#7C3AED", icon: "◆", desc: "Агент бере % від прибутку. Move module автоматично розподіляє після прибуткових операцій. Мотивує провайдерів на якість." },
        ],
      },
      {
        type: "flow", title: "Флоу купівлі та підключення агента",
        steps: [
          "Користувач відкриває Marketplace у wallet-app",
          "Перегляд: стратегія, stats (win rate, PnL), ціна, TEE статус, чейни (Cedra/Sui)",
          "Купівля: оплата CED/USDC → Move contract видає ліцензійний FA token",
          "Marketplace-api нотифікує провайдера → деплоїться інстанс агента",
          "Агент генерує Cedra Key + Sui Key у TEE → публікує attestation",
          "В гаманці: 'Підключити агента' → вибір лімітів для Cedra і Sui окремо",
          "Owner підписує: Cedra AA реєстрація + Sui session key реєстрація",
          "Агент активний на обох чейнах у межах своїх дозволів",
        ],
      },
      {
        type: "agent-metadata", title: "Метадані агента на маркетплейсі",
        fields: [
          "agent_id: унікальний ідентифікатор",
          "strategy_type: DCA | Trend-following | Cedra/Sui Arbitrage | LP Management",
          "supported_chains: [cedra, sui]   // розширюється",
          "cedra_capabilities: [cedex_swap, wormhole_bridge]",
          "sui_capabilities: [cetus_swap, deepbook_orders]",
          "tee_provider: intel_sgx | aws_nitro",
          "cedra_attestation_url: verified endpoint",
          "sui_attestation_url: verified endpoint",
          "pricing: {type: subscription | purchase | revenue_share, amount: N CED}",
          "stats: {trades: N, win_rate: X%, avg_return: Y%, chains_used: [cedra, sui]}",
          "move_audit_report: URL аудиту Move модулів агента",
          "source_code: URL (опційно, для open-source агентів)",
        ],
      },
    ],
  },
};

// ─── Render helpers ────────────────────────────────────────────────────────
function renderBlock(block, sec) {
  const s = (color, extra = {}) => ({ ...extra, color });
  switch (block.type) {
    case "callout":
      return (
        <div style={{ background: block.color + "12", border: `1px solid ${block.color}44`, borderLeft: `3px solid ${block.color}`, borderRadius: 8, padding: 16, fontSize: 12, color: "#C8C8E8", lineHeight: 1.7 }}>
          <span style={{ color: block.color, fontWeight: 700, marginRight: 8, letterSpacing: 1 }}>⚑ {block.label}:</span>{block.text}
        </div>
      );
    case "diagram":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}22`, borderLeft: `3px solid ${item.color}`, borderRadius: 8, padding: "14px 18px", display: "flex", gap: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: item.color, minWidth: 190, letterSpacing: 0.5, paddingTop: 2 }}>{item.layer}</div>
              <div style={{ fontSize: 12, color: "#8888AA", lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      );
    case "comparison":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {[block.left, block.right].map((side, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${side.color}33`, borderRadius: 8, padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: side.color, marginBottom: 14, letterSpacing: 1 }}>{side.label}</div>
              {side.points.map((p, j) => (
                <div key={j} style={{ fontSize: 12, color: "#8888AA", lineHeight: 1.8, paddingLeft: 12, borderLeft: `1px solid ${side.color}33`, marginBottom: 4 }}>{p}</div>
              ))}
            </div>
          ))}
        </div>
      );
    case "flow":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {block.steps.map((step, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "10px 0", borderBottom: i < block.steps.length - 1 ? "1px solid #1A1A2E" : "none" }}>
              <div style={{ width: 24, height: 24, borderRadius: "50%", background: `${sec.color}22`, border: `1px solid ${sec.color}55`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: sec.color, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
              <div style={{ fontSize: 12, color: "#8888AA", lineHeight: 1.6, paddingTop: 3 }}>{step}</div>
            </div>
          ))}
        </div>
      );
    case "tech-grid":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}22`, borderRadius: 8, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: item.color }}>{item.name}</span>
                <span style={{ fontSize: 9, padding: "2px 6px", background: `${item.color}22`, color: item.color, borderRadius: 4, letterSpacing: 0.5 }}>{item.status}</span>
              </div>
              <div style={{ fontSize: 12, color: "#6666A0", lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      );
    case "code-block":
      return (
        <div style={{ background: "#080810", border: "1px solid #1A1A2E", borderRadius: 8, padding: 20 }}>
          <pre style={{ margin: 0, fontSize: 11, lineHeight: 1.7, color: "#6BFFC4", fontFamily: "monospace", overflowX: "auto", whiteSpace: "pre-wrap" }}>{block.code}</pre>
        </div>
      );
    case "note":
      return (
        <div style={{ background: "#0D1A14", border: "1px solid #00FFB233", borderRadius: 8, padding: 16, fontSize: 12, color: "#88C8A8", lineHeight: 1.7 }}>
          <span style={{ color: "#00FFB2", marginRight: 8 }}>◈ NOTE:</span>{block.text}
        </div>
      );
    case "warning":
      return (
        <div style={{ background: "#1A0D0D", border: "1px solid #FF6B3533", borderRadius: 8, padding: 16, fontSize: 12, color: "#C89888", lineHeight: 1.7 }}>
          <span style={{ color: "#FF6B35", marginRight: 8 }}>⚠ CRITICAL:</span>{block.text}
        </div>
      );
    case "balance-model":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}22`, borderRadius: 8, padding: 16, display: "flex", gap: 12 }}>
              <div style={{ fontSize: 20, color: item.color, flexShrink: 0, paddingTop: 2 }}>{item.icon}</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: item.color, marginBottom: 6 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: "#6666A0", lineHeight: 1.6 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      );
    case "providers":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}33`, borderRadius: 8, padding: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: item.color }}>{item.name}</span>
                <span style={{ fontSize: 10, color: "#4A4A6A" }}>{item.type}</span>
                <span style={{ fontSize: 10, color: "#4A4A6A", marginLeft: "auto" }}>{item.chains}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginBottom: 10 }}>
                {item.features.map((f, j) => (
                  <div key={j} style={{ fontSize: 11, color: "#6666A0", paddingLeft: 10, borderLeft: `1px solid ${item.color}33` }}>— {f}</div>
                ))}
              </div>
              <div style={{ fontSize: 11, padding: "6px 12px", background: `${item.color}15`, color: item.color, borderRadius: 4, display: "inline-block", letterSpacing: 0.5 }}>→ {item.verdict}</div>
            </div>
          ))}
        </div>
      );
    case "liquidity-sources":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {block.categories.map((cat, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${cat.color}22`, borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 11, color: cat.color, fontWeight: 700, marginBottom: 10, letterSpacing: 0.5 }}>{cat.name}</div>
              {cat.sources.map((s, j) => <div key={j} style={{ fontSize: 11, color: "#5555AA", lineHeight: 1.8 }}>· {s}</div>)}
            </div>
          ))}
        </div>
      );
    case "recommendation":
      return (
        <div style={{ background: "#0D0D1A", border: "1px solid #0EA5E944", borderRadius: 8, padding: 16, fontSize: 13, color: "#88A8C8", lineHeight: 1.7 }}>
          <span style={{ color: "#0EA5E9", marginRight: 8 }}>◎ РЕКОМЕНДАЦІЯ:</span>{block.text}
        </div>
      );
    case "tree":
      return (
        <div style={{ background: "#080810", border: "1px solid #1A1A2E", borderRadius: 8, padding: 20 }}>
          <pre style={{ margin: 0, fontSize: 11, lineHeight: 1.7, color: "#4A8A6A", fontFamily: "monospace", overflowX: "auto" }}>{block.tree}</pre>
        </div>
      );
    case "tech-stack":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: "1px solid #1A1A2E", borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 10, color: sec.color, fontWeight: 700, marginBottom: 8, letterSpacing: 1 }}>{item.category.toUpperCase()}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {item.techs.map((t, j) => <span key={j} style={{ fontSize: 10, padding: "3px 8px", background: "#1A1A2E", color: "#6688AA", borderRadius: 4 }}>{t}</span>)}
              </div>
            </div>
          ))}
        </div>
      );
    case "security-layers":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}22`, borderLeft: `3px solid ${item.color}`, borderRadius: 8, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: item.color, marginBottom: 10 }}>{item.level}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6 }}>
                {item.measures.map((m, j) => <div key={j} style={{ fontSize: 11, color: "#6666A0", paddingLeft: 10, borderLeft: `1px solid ${item.color}22` }}>{m}</div>)}
              </div>
            </div>
          ))}
        </div>
      );
    case "marketplace-model":
      return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {block.items.map((item, i) => (
            <div key={i} style={{ background: "#12121F", border: `1px solid ${item.color}33`, borderRadius: 8, padding: 16 }}>
              <div style={{ fontSize: 18, color: item.color, marginBottom: 8 }}>{item.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: item.color, marginBottom: 8 }}>{item.model}</div>
              <div style={{ fontSize: 12, color: "#5555A0", lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      );
    case "agent-metadata":
      return (
        <div style={{ background: "#080810", border: "1px solid #1A1A2E", borderRadius: 8, padding: 16 }}>
          {block.fields.map((f, i) => <div key={i} style={{ fontSize: 11, color: "#4A6A8A", lineHeight: 1.9, fontFamily: "monospace" }}>{"  "}{f}</div>)}
        </div>
      );
    default: return null;
  }
}

export default function AgentWalletResearch() {
  const [active, setActive] = useState("overview");
  const sec = sections.find(s => s.id === active);
  const data = content[active];

  return (
    <div style={{ minHeight: "100vh", background: "#0A0A0F", color: "#E8E8F0", fontFamily: "'IBM Plex Mono', monospace", display: "flex", flexDirection: "column" }}>
      <div style={{ borderBottom: "1px solid #1A1A2E", padding: "16px 32px", display: "flex", alignItems: "center", gap: 16, background: "#0D0D18" }}>
        <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #00FFB2, #06B6D4)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, color: "#000" }}>C</div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 2, color: "#00FFB2" }}>AI AGENT WALLET</div>
          <div style={{ fontSize: 11, color: "#4A4A6A", letterSpacing: 1 }}>CEDRA + SUI · MOVE-NATIVE · NON-CUSTODIAL · 2026</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["MOVE VM", "CEDEX", "SUI", "TEE", "NON-CUSTODIAL"].map(tag => (
            <span key={tag} style={{ fontSize: 9, padding: "3px 8px", border: "1px solid #1A1A2E", borderRadius: 4, color: "#4A4A6A", letterSpacing: 1 }}>{tag}</span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flex: 1 }}>
        <div style={{ width: 220, background: "#0D0D18", borderRight: "1px solid #1A1A2E", padding: "16px 0", flexShrink: 0 }}>
          {sections.map(s => (
            <button key={s.id} onClick={() => setActive(s.id)} style={{
              width: "100%", padding: "10px 20px", background: active === s.id ? "#12121F" : "transparent",
              border: "none", borderLeft: active === s.id ? `2px solid ${s.color}` : "2px solid transparent",
              color: active === s.id ? s.color : "#4A4A6A", cursor: "pointer", textAlign: "left",
              fontSize: 12, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 10,
              letterSpacing: 0.5, transition: "all 0.15s",
            }}>
              <span style={{ fontSize: 14 }}>{s.icon}</span>{s.title}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, padding: "32px", overflowY: "auto", maxHeight: "calc(100vh - 69px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
            <span style={{ fontSize: 24, color: sec.color }}>{sec.icon}</span>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>{data.title}</h1>
          </div>
          {data.blocks.map((block, bi) => (
            <div key={bi} style={{ marginBottom: 28 }}>
              {block.title && (
                <div style={{ fontSize: 11, letterSpacing: 2, color: "#4A4A6A", marginBottom: 14, textTransform: "uppercase" }}>{block.title}</div>
              )}
              {renderBlock(block, sec)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}