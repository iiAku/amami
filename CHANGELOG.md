# Changelog

## [0.19.0](https://github.com/melon-dog/amami/compare/v0.18.0...v0.19.0) (2026-12-17)


### Features

* **onboarding:** refine derivation path and curve layout ([f06a06d](https://github.com/melon-dog/amami/commit/f06a06df310f71a37c5537b28956c707961d3aa7c213fbec9be0c3bcb5d40c45))
* **onboarding:** support tz2 and tz3 curves ([a44d8be](https://github.com/melon-dog/amami/commit/a44d8be1e5b9afbe4ca24dd1f360a15492a31c8c7cfeec8a204dbf1e3671e082))


### Bug Fixes

* **ledger:** validate returned key pair on restore ([f1a232f](https://github.com/melon-dog/amami/commit/f1a232f1dffbae4e5b71e1e6609e23d063569b22fc48078b9b865dd4971d453d))

## [0.18.0](https://github.com/melon-dog/amami/compare/v0.17.0...v0.18.0) (2026-12-17)


### Features

* **multisig:** add tutorial page and remove clipboard wording ([f3910ab](https://github.com/melon-dog/amami/commit/f3910ab888d7b942c6820426152d8ae61ce0dabef970ccf0b59bda1e0beb3d90))

## [0.17.0](https://github.com/melon-dog/amami/compare/v0.16.0...v0.17.0) (2026-12-17)


### Features

* **accounts:** add public account info modal ([14725db](https://github.com/melon-dog/amami/commit/14725dbc62d5b65b003c3ea4ed3a70fb6b5d962dae2c7b3930d3e8943d4e7a56))
* **multisig:** add guided native multisig setup and signing wizards ([0746815](https://github.com/melon-dog/amami/commit/074681571e7df6be8f402aba923ecdc1dc97fb8544da53d82631cd47ded930f9))
* **multisig:** add safe back navigation to wizards ([3b909cf](https://github.com/melon-dog/amami/commit/3b909cf1eab97462d7d635236fb023a214c364efa6379bfe5065bb814798bd71))
* **multisig:** clarify wizard continue button labels ([3176176](https://github.com/melon-dog/amami/commit/3176176265dccba3538caf959ed21c58a6ac13ca35446bbeb7262994c8ead9c5))
* **multisig:** disable incomplete multisig operations ([10d56f5](https://github.com/melon-dog/amami/commit/10d56f56d22c72b7aaf660425f6def3068bc7dcf9c36483d5c86522c37e1b312))
* **multisig:** label final proof action consistently ([f37c2c7](https://github.com/melon-dog/amami/commit/f37c2c743bf8074f7ee66dd3819eae660c84f1abe677f656e5632fa8cdda7105))
* **multisig:** polish wizard account selectors and JSON fields ([0989564](https://github.com/melon-dog/amami/commit/09895646965d676239469500a9b3364c81cb15cc999a7770086a5a30d75f168e))
* **multisig:** refine request actions and setup wizard width ([baf106d](https://github.com/melon-dog/amami/commit/baf106def769a468056b7e6f00a30fba3603a59c45877c6fe914ce87dbb78ce1))
* **multisig:** refine wizard layout and JSON paste controls ([77464d1](https://github.com/melon-dog/amami/commit/77464d1e0d2aeb7b976a4901537bfdcb2ad3e6927d6933041e160459140efe2e))
* **multisig:** regenerate and share ready JSON later ([a60f0fb](https://github.com/melon-dog/amami/commit/a60f0fb22b3e6e92ee3151d07db8e4b4ff97ddb55650be66e6630d2bd8effbd5))
* **multisig:** share reveal proof requests and fragments ([f270b8c](https://github.com/melon-dog/amami/commit/f270b8c914b07613652ebe63bacd35b212ee26c74be67039c7efb0a4802cbaa4))
* **multisig:** support external operation signing requests ([3b10693](https://github.com/melon-dog/amami/commit/3b10693c721b64da9c191e31a56c767b8ae84ceb6c1c0f94e65b74e930cab525))
* **tz4:** add multisig comparison page and contextual links ([b013af9](https://github.com/melon-dog/amami/commit/b013af93a9c7ab639a0eaf69901fc3bdf5cb642ff711d079028aaffb26a9e9f7))
* **tz4:** generate random tz4 addresses in onboarding ([25b2077](https://github.com/melon-dog/amami/commit/25b20771ec8b76b38229d1232e3fc0de2f4ac6415a7bf1ffc447e0858a66fd63))
* **tz4:** support BLS accounts and native multisig ([84fece4](https://github.com/melon-dog/amami/commit/84fece4b0feec15956536fe89a3b348d6c77eeadd118e25f7e60056fa75e6094))
* **web:** add downloads page and move landing to web-landing ([370019c](https://github.com/melon-dog/amami/commit/370019c2640186e02c87dc29669dd4cc9c2b6eeae0c082d69069158f369c1e96))
* **web:** apply mainnet gradient to shell pages ([01f01f7](https://github.com/melon-dog/amami/commit/01f01f7b6a61e4692bceeced3a649c4226f64147ce45bcc2f018bd4648bda3fc))


### Bug Fixes

* **bls:** validate proofs and centralize possession helper ([134efc2](https://github.com/melon-dog/amami/commit/134efc2ccaeed9f4bc6b0e2a667ca5bef7abc9449517c6c12172bc9b163bf471))
* **multisig:** apply estimates and simplify native signing request ([646dadb](https://github.com/melon-dog/amami/commit/646dadb56ea00ebdb59e27689da1ff502ec78a04b893608a180e30a981a33d09))
* **multisig:** guard actions until reveal proof is available ([9f5cae3](https://github.com/melon-dog/amami/commit/9f5cae3a3c3f61494b7cfffaee311c502d645ab3770bccf23095dd9cf0fe68fb))
* **multisig:** handle native multisig proof and removal actions ([dbd8fad](https://github.com/melon-dog/amami/commit/dbd8fad4d4a87d1fd03bc5e43b0f78b20db0b764a1aea541fa85c0195eeaf9e0))
* **multisig:** keep reveal proof fragments editable and validated ([400cbff](https://github.com/melon-dog/amami/commit/400cbff081bb75940a8f307036235b643225f86ce3e818595e8b4fe8b7761680))
* **multisig:** let participants complete setup in the same wizard ([ddbcb9c](https://github.com/melon-dog/amami/commit/ddbcb9c1855f34d9a4fad5dcc70b7e986a39eeac977021d535d49f7f5ef5dd42))
* **multisig:** reject duplicate creations and validate approvers ([20962d5](https://github.com/melon-dog/amami/commit/20962d55e9353de0dd5578600c58a419353e2c8042070d77a552e4da8d1c3f98))
* **multisig:** require complete local fragments and verify setup chain ([4f60fbf](https://github.com/melon-dog/amami/commit/4f60fbf244f3bf11497560187e83f5196726b5e75144770507ac8d111ecf968a))
* **multisig:** validate external signing and proof requests ([2e2862f](https://github.com/melon-dog/amami/commit/2e2862f0540b4443619e628e61187c3db470e63221a9fd8c5d63bd3233c2edb3))
* **multisig:** validate imported shares and split proposal modal ([a379248](https://github.com/melon-dog/amami/commit/a37924897767f57bc3f6929c3f4b58babed57d76b6007f8f133cf078c29ec954))
* **multisig:** validate native signing requests ([ae15e57](https://github.com/melon-dog/amami/commit/ae15e57eec37594c68540456c18955d22eb042f1bc75ba74ef314fec48bf6a51))
* **multisig:** validate setup packets and preserve fragments ([e95be54](https://github.com/melon-dog/amami/commit/e95be5473523a947ba3a1aa2c0c84939e95a14dbd96b20170fa04432d3c1f5c9))
* **state:** prune legacy native multisig requests ([e88227a](https://github.com/melon-dog/amami/commit/e88227aff97b16ba26bf293eec0fa580b04995cbdaf3d0a3a715c758ed1a4231))
* **tz4:** harden backup confirmation for generated addresses ([25d4aaf](https://github.com/melon-dog/amami/commit/25d4aaf12ea38389b0d4180ba89fac081c0967383a7ba4a77858ab66ba79793f))
* **ui:** align multisig review and staking notices ([db9bc0f](https://github.com/melon-dog/amami/commit/db9bc0fb332ecac9beb50f673463b6d9c0947d422120d046fff6bb4ab3725df1))
* **ui:** hide exchange controls for local multisig participants ([2e138b7](https://github.com/melon-dog/amami/commit/2e138b7659ca7914b372b7bafa8613d237087204f8da7788bd73b8b598483873))
* **ui:** refine native multisig request and address selection ([57deddb](https://github.com/melon-dog/amami/commit/57deddb984505f04a5a9804b0f4e629f57fc608be7d460fbdd129fb4b6bacb7a))
* **ui:** rename native tz4 multisig option ([ea9d6c1](https://github.com/melon-dog/amami/commit/ea9d6c127b5ec8f2f39b379300ff4d160cb3dcde1539560a50d6a624594e6344))
* **ui:** use shared copied notice for secret copy button ([29591d5](https://github.com/melon-dog/amami/commit/29591d512ff1fd9c7142fc4ac951aa3b90c9f48a6bf2e244491517bb761cb49b))


### Refactors

* **landing:** build release download links from package version ([0178d58](https://github.com/melon-dog/amami/commit/0178d58c4af77002752ae8fefc3b2bcc3d239ed1607134430d541a33f87d93c1))

## [0.16.0](https://github.com/melon-dog/amami/compare/v0.15.0...v0.16.0) (2026-12-16)


### Features

* **landing:** align design with app and add direct downloads ([f9c6821](https://github.com/melon-dog/amami/commit/f9c6821abb231f61400946fadb93d667adcdfbfe21ee29ba2fd12642f02a1653))
* **web:** add SEO metadata and social preview assets ([9b50aaf](https://github.com/melon-dog/amami/commit/9b50aafa44423a1e5b703ee948a0afde14d5eef654616f5176ce2cd7f83b8c4b))


### Bug Fixes

* **ui:** contain the batch signing modal and pad its operations list ([277fb50](https://github.com/melon-dog/amami/commit/277fb50601ec74ec06ab241690dcf834d6457b319c3be78468b99cfe2d434f7f))
* **ui:** stabilize dialog resizing during child animations ([8a16e05](https://github.com/melon-dog/amami/commit/8a16e054d70e9fe1be2700a231a73ef0db018f47f059c3ac858b08507e6322f0))
* **ui:** tighten the inline Send button typography and icon ([79600e9](https://github.com/melon-dog/amami/commit/79600e939dae9fb63296403d369a9886729e49155c279c7129486068b4716bf6))


### Refactors

* **accounts:** align rewards, tokens and batch headers with Home ([9ffb645](https://github.com/melon-dog/amami/commit/9ffb64530e17bfaea54bb7df272a2de8d0849b6506196bfa997d18bf152df005))
* **beacon:** align the request modals with the shared modal header ([7a7d57e](https://github.com/melon-dog/amami/commit/7a7d57ec6eec26441819673bc35300294d6d79732fc5dcaf521bb976bdfa87fe))
* **landing:** restructure cards with modal layouts ([2dd1efb](https://github.com/melon-dog/amami/commit/2dd1efb872f4669a7552fa8bf36829e43522129ece86491e31aeead563c9fdbe))
* **ui:** align drawer close controls with modal close buttons ([9fff30d](https://github.com/melon-dog/amami/commit/9fff30dbd6b48fcd77101ab32340eb38e7b28a72204cce204eda5add5a696721))
* **ui:** align sign and result headers with shared layouts ([8e0cc96](https://github.com/melon-dog/amami/commit/8e0cc9682ef68e1c750d64a2a5df030524648096df49b9195baf249be2c007a7))
* **ui:** modernize the remaining form and confirmation dialogs ([c9cdcea](https://github.com/melon-dog/amami/commit/c9cdcea3f5283961a072e876f2ccec8735b105f33d3bbc0457e95aca71b89927))
* **ui:** render FA standard labels as typography ([d80327e](https://github.com/melon-dog/amami/commit/d80327e44000598fbeaf14632241cc3f4f2a8c99f7347729f235f79e19c55a60))
* **ui:** share the modal header across dialogs ([bea9af5](https://github.com/melon-dog/amami/commit/bea9af546e73e18665d68f006db9763f7446c524a609f9962a9524f057229ba0))
* **ui:** use Geist Mono for contract standard labels ([685f586](https://github.com/melon-dog/amami/commit/685f586ef193cc4033a5d16dc5578861daad2f53a6cd45f5704f507b91fb633c))

## [0.15.0](https://github.com/melon-dog/amami/compare/v0.14.1...v0.15.0) (2026-12-15)


### Features

* **accounts:** show a pending badge on multisig tiles ([ec1bbf9](https://github.com/melon-dog/amami/commit/ec1bbf9b2ddb52cb8fce210eacca029cc52a7e40443fe1877e1330abd930c374))


### Bug Fixes

* **data-polling:** avoid empty operation pages and redundant multisig scans ([7e33561](https://github.com/melon-dog/amami/commit/7e33561c439474940426e6b22c961f866fb2c38738130c692c2eb855647b25c7))
* **earn:** disable staking actions for contract multisigs ([58eaa59](https://github.com/melon-dog/amami/commit/58eaa59380893eff47b73c81f952eabb90e935149386c0cd5aad7a18df3f8e91))
* **earn:** show unsupported staking notice for contract multisigs ([1eff865](https://github.com/melon-dog/amami/commit/1eff8657a0ec0630a1afe29247f565fe8f8b281d8ebc9270d40f06a08f000916))
* **home:** match the seedphrase row to the shared filter row ([e849dea](https://github.com/melon-dog/amami/commit/e849dea5995484d9426837248ad311f32574954e8e81eace76088aad91a08264))
* **staking:** fall back to default protocol settings on custom networks ([a825df6](https://github.com/melon-dog/amami/commit/a825df6c95ea43fa15291b3385c2a67567b5c02d1e724c129c3cf0c865306c71))
* **state:** align default protocol settings with current Tezos constants ([25c0e86](https://github.com/melon-dog/amami/commit/25c0e861fadc1403962cd92f32da2118f23b14e1400071cbb30686e582b05d56))
* **tokens:** format token amounts without precision loss ([8d75695](https://github.com/melon-dog/amami/commit/8d75695a9e14fefec01fa9f48d98f853eb781be0fa9cdd49ed6f51363124da19))
* **ui:** keep the delegate recipient inline and clear the execute scrollbar ([078816a](https://github.com/melon-dog/amami/commit/078816a7a2c21cb52b2bf39e0b9805001ae3e22d6b12ae54ea037fdff001c42a))
* **ui:** keep the delegate recipient inline and clear the execute scrollbar ([0703a1a](https://github.com/melon-dog/amami/commit/0703a1a8731d392f907b1f77e9f6acb09f23e428e0d14c8412a3b57cf38c71f2))
* **ui:** keep the delegate recipient inline and clear the execute scrollbar ([2107de7](https://github.com/melon-dog/amami/commit/2107de7c97cb465d83aec9f2bea104acd6f21ab2b0d75badabd415d142b1949f))


### Refactors

* **accounts:** overlay the ledger and multisig badges on the identicon ([bcb3516](https://github.com/melon-dog/amami/commit/bcb3516870b303321ac01bc8d6913f1e3605df9755746ce7916a64ca6452b50c))
* **accounts:** show a pending badge on multisig tiles ([9db8612](https://github.com/melon-dog/amami/commit/9db8612f91b7d345c5d878c756ac2a01424749050a313eb6ca2483de2319cf0b))
* **accounts:** tint every account tile with its identicon color ([eebd946](https://github.com/melon-dog/amami/commit/eebd9468ab44ecc4e862a6428060437a615dced0b85f42888f36a4c86d68ae94))
* **ui:** flatten the multisig pending list ([8fba745](https://github.com/melon-dog/amami/commit/8fba7451cc42331bdce041aa0b36c49e4b880cd4e20a3976af7fb45d86e34602))

## [0.14.1](https://github.com/melon-dog/amami/compare/v0.14.0...v0.14.1) (2026-12-15)


### Bug Fixes

* **batch:** modernize the submit batch sign page ([007f202](https://github.com/melon-dog/amami/commit/007f2027a8bc61b7c61f3dc956e00e90e75d1807f48176a892581ba978db03e8))
* **beacon:** preserve the pairing request protocol version ([2365d93](https://github.com/melon-dog/amami/commit/2365d93360467dc5b5c262f001a46ea97f7f7e7c3a1135b8039448921b0f2488))
* **beacon:** remove Beacon mentions from user-facing copy ([0a5f0d9](https://github.com/melon-dog/amami/commit/0a5f0d97841cde557a33fa8ce1d065ca0e15b736523d066b8a053ca2ba230f87))
* **contacts:** update contact address placeholder ([06b81c7](https://github.com/melon-dog/amami/commit/06b81c73dad2885e0daa945d6ff5206b327b227ec7fa1eb98b877ee796bb3bb4))
* enforce unique multisig labels and global contacts ([9dad881](https://github.com/melon-dog/amami/commit/9dad8814d0b58c1c13b3590d55cecad2b6b07e0835476c1da336da7b88f56cd3))
* **nfts:** handle invalid creator metadata in properties ([6009010](https://github.com/melon-dog/amami/commit/6009010b88b542bce42301355f4c8e09819833ea6c6ac54fce7a1668dcf20a61))
* **operations:** balance the vertical spacing between operation rows ([3587e96](https://github.com/melon-dog/amami/commit/3587e967432179d378bd6cb2665738a30a27000ec87c627af396479859cc945c))
* **operations:** keep multiple token transfers per transaction ([cb36af0](https://github.com/melon-dog/amami/commit/cb36af0289124007a371aa5dcf1f020487746257566b453651c7bd08de0cc5ab))

## [0.14.0](https://github.com/melon-dog/amami/compare/v0.13.0...v0.14.0) (2026-12-14)


### Features

* **backup:** import v1 and v2.1 backups ([1770a83](https://github.com/melon-dog/amami/commit/1770a83459135fd676547aa7b290a315bfaf0eb673a2a294891538e95734fae0))
* **backup:** version the format and drop cached data ([dc3f74b](https://github.com/melon-dog/amami/commit/dc3f74b3532317b9be8a7765da63c1b4c5cedd81f83cb907440f2acf7ad49665))


### Bug Fixes

* **backup:** keep the state version in restored backups ([c54e4c2](https://github.com/melon-dog/amami/commit/c54e4c2e8068148421e6cd8f1ca39b35843bbd5d1cefac7d0fecb97312c352f8))


### Refactors

* **backup:** drop Umami legacy formats and harden imports ([96a52a7](https://github.com/melon-dog/amami/commit/96a52a79afc356f847a6f19c4aa3648d22890c022fefbaea963aa9faa385f086))
* **backup:** remove the unused crypto-js format ([a6c87ae](https://github.com/melon-dog/amami/commit/a6c87aeee8033459ca9e154b69eedcdbab64c6c6d1a607bcd3937f0fb1db4714))
* **crypto:** make the encryption KDF self-describing ([0c7fd22](https://github.com/melon-dog/amami/commit/0c7fd22cb426f9a06d92bdbe907d64f154b01a4ca9307b02703eee21712fe912))

## [0.13.0](https://github.com/melon-dog/amami/compare/v0.12.0...v0.13.0) (2026-12-14)


### Features

* **accounts:** cache per-account tez and staked amounts ([20db248](https://github.com/melon-dog/amami/commit/20db248e6457920aac3c45ca800be03dfd387a2404731570a99f11f177e1e7b5))
* **accounts:** cache the nft preview count per account ([80ab9b9](https://github.com/melon-dog/amami/commit/80ab9b985e80a168d6827f0d17834d19d61a92482bee98d889d7a39fc22138bd))
* **sidebar:** cache the last shown balances per network ([b8f6c59](https://github.com/melon-dog/amami/commit/b8f6c5983435dca03a5d045d5dcb185b84e43225e0189bae24d54b3b8b663b36))


### Bug Fixes

* **accounts-filter:** close the menu after selecting in exclusive mode ([52b3260](https://github.com/melon-dog/amami/commit/52b3260b93a42dee468bdb6fc663d98d5a1351cdd314bfcd1fbef50908e47920))
* **accounts:** show 0 tez for empty or unrevealed accounts ([6d028bf](https://github.com/melon-dog/amami/commit/6d028bf7fa05c43b1b80e4c6a918283cb40b78cf4c98ade1154dee32bef846ed))
* **sidebar:** animate the staked block and match its skeleton geometry ([824ec11](https://github.com/melon-dog/amami/commit/824ec11d036e8070a5f10efdc3b36e584e51cf06fae9a0819c526638521bd897))
* **sidebar:** hide the staked total when it is zero and show 0 for empty balances ([0281f9c](https://github.com/melon-dog/amami/commit/0281f9cc06067fa3739a1442f3ad232d68c29cd09ad517b0d355948d4cde9882))


### Refactors

* **ui:** align the staking and delegation sign pages with send ([a20e8ba](https://github.com/melon-dog/amami/commit/a20e8ba68e4329433dc698f66789be57a127b8c0381c5c1754257394967979ef))
* **ui:** flatten the pending unstake requests ([78af6e4](https://github.com/melon-dog/amami/commit/78af6e466c40fba7b96d795c13d42ad07374a72cdd7d6d290e5db7d3fbe2d6a0))
* **ui:** modernize the delegate and stake notices ([19b1216](https://github.com/melon-dog/amami/commit/19b12166aa1396970a62601ef9ff678d8923215c3dc567e00353b45b2818dbae))
* **ui:** modernize the delegation and staking form pages ([3fe54a5](https://github.com/melon-dog/amami/commit/3fe54a5c7cbdb30748a7dff3e30dad8c505e799ada1ffcc9094a0c6fb81307c0))
* **ui:** modernize the multisig approve and execute modal ([93b9e7a](https://github.com/melon-dog/amami/commit/93b9e7a11992dcbfd8ef80fe1746bab21d64630fc1bf5ccbbf2a7244a53551ca))

## [0.12.0](https://github.com/melon-dog/amami/compare/v0.11.0...v0.12.0) (2026-12-13)


### Features

* **updates:** allow previewing the update flow in development ([d0a53d9](https://github.com/melon-dog/amami/commit/d0a53d90fe65cdeb709c9571688396d5795ca57d9c0a5bcc6f2f9164e0c1cc50))


### Refactors

* **ui:** restyle the update dialogs and cover the full progress track ([750d1e5](https://github.com/melon-dog/amami/commit/750d1e513fb923119b709b2457e14d35c74f55ba42b033c5e4c6d92ed496567a))

## [0.11.0](https://github.com/melon-dog/amami/compare/v0.10.0...v0.11.0) (2026-12-13)


### Features

* **rewards:** add reward history to the earn tab and a rewards page ([b6601e9](https://github.com/melon-dog/amami/commit/b6601e9a1c295f344bcdf60b951719ce125ba0e620be8671e52f96ae4d7c7c7a))
* **rewards:** fetch 12 cycles per page ([ef25372](https://github.com/melon-dog/amami/commit/ef25372a8954384d853b8a418082fcb693d25f336e69517f6817bdfe998c3d2b))
* **rewards:** lazy load rewards and refine the rewards page ([a1bd4fb](https://github.com/melon-dog/amami/commit/a1bd4fb7ed18694fb1aefc02a08b39bd4a0afbc392758a4cd3b8d81ca0bc9043))
* **rewards:** show every completed cycle with delegation and staking fees ([8ab3b38](https://github.com/melon-dog/amami/commit/8ab3b38788cf18c7ab0d9d156e366d7e2632cfdc9d96f29a0f040ca1ae13c957))
* **rewards:** use a compounding icon for staking rewards ([41e2694](https://github.com/melon-dog/amami/commit/41e2694bdba0019aff720752a43082847574c5249249d57fbbfceac9fa0e8a8d))


### Bug Fixes

* **accounts-filter:** clear the selection when every account is selected ([2fdada5](https://github.com/melon-dog/amami/commit/2fdada54ec8428ce01a50369f487b28d1b6e74f24be675a6487aff907e552c5e))


### Refactors

* **ui:** mirror the rewards rows in the skeleton ([1227b71](https://github.com/melon-dog/amami/commit/1227b71847e3de202f4191c1cff3fb7b0af9a30b5a5663277ead6d7cf2b85f6a))
* **ui:** use the shared primary style for the update button ([ffa308b](https://github.com/melon-dog/amami/commit/ffa308b3f8027afa4362e09b6af3a69554c31cf64624531a1b60fa3d71a6f8a4))

## [0.10.0](https://github.com/melon-dog/amami/compare/v0.9.1...v0.10.0) (2026-12-13)


### Features

* **updates:** block the app while an update installs ([1200751](https://github.com/melon-dog/amami/commit/1200751f478763ff1aa73f32c5fde4f4d6a1213fa96d62862cd6e95cbf8a48e8))


### Bug Fixes

* **batch:** only flag pending batches when there are any ([de05c8a](https://github.com/melon-dog/amami/commit/de05c8a0af979ff9964bd262572d2324061d5bbf6ee730b909e08921ad380254))
* **ui:** close popover menus after an action ([1594938](https://github.com/melon-dog/amami/commit/15949380cb3fd2155803bec8c23a3e3bf3251999dcb80207872c55666b2cbf60))
* **ui:** position tooltips with floating-ui in the top layer ([a29be28](https://github.com/melon-dog/amami/commit/a29be28944f7f16c547eb65d2450c1fedb0cf488feb9dd1a88e017b558d7fa58))
* **ui:** style the native file inputs as buttons ([1d4f91c](https://github.com/melon-dog/amami/commit/1d4f91c7ecc34b12afe8de1eb931d5dc58634c339f0443a945b9bd3432115eae))


### Refactors

* **ui:** compact the nft quantity row and let its input grow ([25227bb](https://github.com/melon-dog/amami/commit/25227bbfde70645c06d260ce9da59b55335ee7e2f02d5e7b7f64fadcb614bc57))
* **ui:** drop the blurred backdrop from the nft drawer media ([125cf34](https://github.com/melon-dog/amami/commit/125cf343f1af24db8131ba2772b217d6dcc23bec3dfe179cdf4ad82c9f1eaa36))
* **ui:** give the nft drawer a poster media and a fixed send footer ([6fcf116](https://github.com/melon-dog/amami/commit/6fcf116c572cb1efaf7d8c67a770b5d9f56449d084993f3c0daf62f68340c55f))
* **ui:** modernize the account selector surface and rows ([e24e42d](https://github.com/melon-dog/amami/commit/e24e42d49078ed2c31db839f507395b0e1ef7459aab6a847782b88438c3d4dea))
* **ui:** modernize the confirmation modal and clear the dialog top buttons ([898b41c](https://github.com/melon-dog/amami/commit/898b41c0f6e25aa2238063738b689635beb80372b6324a63f8067d844e524a51))
* **ui:** modernize the dApp contract call sign page ([97a50e1](https://github.com/melon-dog/amami/commit/97a50e141a064d6c935d7fea25e2486467e84ac5b43f0100facaf7e30231ae22))
* **ui:** show the network like the send modal in beacon headers ([9db4055](https://github.com/melon-dog/amami/commit/9db4055294fcc9046df5fa8d2f5e170d7351a9d3ade7d1bc2866d160fef76e2e))
* **ui:** show the submitted step after multisig and beacon operations ([bdef620](https://github.com/melon-dog/amami/commit/bdef620b19fdeec918c14ddc9232d619df4e073fcc1dc0a69e39985c0a01bacc))
* **ui:** unify focus styles and prune the button and card APIs ([676c1dd](https://github.com/melon-dog/amami/commit/676c1dd62c8cb6556f23921851939132050d140b0f64a60e1c9c6c7911eb4415))
* **ui:** use the shared flow heading on every sign page ([5f5f8db](https://github.com/melon-dog/amami/commit/5f5f8dbc91ebe330fb9ee5606e0c971d8fa0f94d8d616fed4e729435efe2bb29))

## [0.9.1](https://github.com/melon-dog/amami/compare/v0.9.0...v0.9.1) (2026-12-12)


### Bug Fixes

* **ui:** replace nested interactive elements with button links ([2c5fdea](https://github.com/melon-dog/amami/commit/2c5fdeadf1d330f7eab1748ff65b19949e38847091954b807ee8ce2ed92cd3dc))

## [0.9.0](https://github.com/melon-dog/amami/compare/v0.8.0...v0.9.0) (2026-12-12)


### Features

* **ui:** link the app version to its github release ([7cc0eb7](https://github.com/melon-dog/amami/commit/7cc0eb7663247429318db94f1dde2ee83f96f1188e023c18872dd571a671f0ab))


### Bug Fixes

* **nfts:** center the owned count badge text ([423469f](https://github.com/melon-dog/amami/commit/423469f3cc1898a0ed7d4721aa434ad0e311fcf6363f6df895ee7639a1cacb5e))
* **nfts:** reveal the owned count badge on hover in the grids ([2daeeb1](https://github.com/melon-dog/amami/commit/2daeeb1ba894f2e4c3c31c5f8767ecb209f6cf726214de4b5b878da63ea8214b))
* **operations:** let the operations list reach the bottom of the page ([5832dc2](https://github.com/melon-dog/amami/commit/5832dc2286037ff11e9f0555584e666b00dadaadeb73c7af017924a5d2f94396))
* **sidebar:** link the brand header to the accounts section ([d579f80](https://github.com/melon-dog/amami/commit/d579f80b81a5cf225d46226d5b474cd02f4b732bdc8230d989935906c6c9a17d))
* **ui:** position popovers with floating-ui and portal them into the top layer ([e6b7742](https://github.com/melon-dog/amami/commit/e6b7742bda3a600a32b17d7c0680a47e67918fcf0ab00c2d9d858abbdbd233e4))
* **ui:** render the app version in monospace ([ddc1c06](https://github.com/melon-dog/amami/commit/ddc1c06532b480815604eca7ead1d0bd3119fa8d5ce27e566f1bee8b857d04c1))
* **ui:** space the refetch control from the top bar actions ([1133aa6](https://github.com/melon-dog/amami/commit/1133aa6e8ca2e53f520f62530fe40fe208477670006e356c84822feeae28e01a))


### Refactors

* **help:** group the help links into flat row panels ([98f30d2](https://github.com/melon-dog/amami/commit/98f30d25fc5221f60f79b5e18e5dd4a9761b97ef57d9f1ba07a57d9557266b61))
* **settings:** add a persisted dollar amounts toggle ([e7c0f00](https://github.com/melon-dog/amami/commit/e7c0f0093dc5f2f95a40835e77b3186901c4e9999aeda610b471fadb419bc3e7))
* **settings:** group the settings list into flat row panels ([faef89e](https://github.com/melon-dog/amami/commit/faef89ecfc860c0dc6eeb03ce6765fe880140e8e6807ef3fea702928c25c7c99))
* **settings:** tighten the drawer rows, logs and toggles ([de1eb6f](https://github.com/melon-dog/amami/commit/de1eb6fd35e21e06187e6273244f5a151712ae749b0a6653a62dd3a9a5eb3c87))
* **ui:** align the side navigation with the shared visual language ([d3e096d](https://github.com/melon-dog/amami/commit/d3e096d9e4f74b9b5c399c22f148840183d6bb7202f25f07a9d0a679dfe0fddc))
* **ui:** drop the app name from the version label ([0be0142](https://github.com/melon-dog/amami/commit/0be0142615d966f7fc3af0e7e6719f6634d19c61a8b4394c8487a6bf00c678c0))
* **ui:** enlarge the sidebar wordmark ([9c06208](https://github.com/melon-dog/amami/commit/9c0620811cfa7845f06f4d38f3099e47933d733ba374c3b90e6eb9ae3c3a2301))
* **ui:** flatten the multisig approvers section ([5b3177d](https://github.com/melon-dog/amami/commit/5b3177d295e3a7d2fe58bcb7e11c2136d5d0d023ff5f116cdf6ecb2b30abd91d))
* **ui:** lighten the side navigation icons ([ae8b879](https://github.com/melon-dog/amami/commit/ae8b879dd46b9b5023903d884558356bf18ac282d02a6061b38cc71c8fbba383))
* **ui:** modernize the onboarding and multisig modals ([6764724](https://github.com/melon-dog/amami/commit/6764724673ac4667a5ad2b08dbca8b2568c6c721ec4a8cbea8bf0e610319feda))
* **ui:** polish the sidebar brand row and network selector ([c717206](https://github.com/melon-dog/amami/commit/c717206adfca4aa62393172969c5fa3f61f928e4eff65f78b886b1d56f87c532))
* **ui:** redraw the tokens icon as a centered coin in perspective ([a52b05e](https://github.com/melon-dog/amami/commit/a52b05e9bccd34d7600c12f30c1c044e28c2f48659c41145a581b747e5cdb315))
* **ui:** refine the sidebar brand lockup ([09ccb30](https://github.com/melon-dog/amami/commit/09ccb30ac51675010f199c7d8b39df2b5ed6f324bf2a064fd5efffe95fcba1eb))
* **ui:** replace the blue accent with a subtle green ([74f4ff0](https://github.com/melon-dog/amami/commit/74f4ff09dae4cbdf010cf6d4a9ddaee5fa9ea91b773d458c86cf814315f39a9f))
* **ui:** rework the sidebar header and network indicator ([2e5c61c](https://github.com/melon-dog/amami/commit/2e5c61cc5ab22fd1fcdcabdd7fae8ab5d3c4bfe6605ca536db5ca915a5a96bcb))
* **ui:** soften the top bar refetch control ([e636f57](https://github.com/melon-dog/amami/commit/e636f57ee07146beb7362dd20a3d275e0568461000a14105f7530fe333d9b9f1))
* **ui:** square the active navigation indicator and its item edge ([0531f9c](https://github.com/melon-dog/amami/commit/0531f9c6cbb9baeeb7aff284334c72a482b4de8b1c83c8237326affc978b5455))
* **ui:** thin the side navigation icon strokes ([6d49d9f](https://github.com/melon-dog/amami/commit/6d49d9ffcce04a6228ac9aa80c9553b7c3b4677a9d6fc5508f42a27c563b35bd))

## [0.8.0](https://github.com/melon-dog/amami/compare/v0.7.1...v0.8.0) (2026-12-11)


### Features

* **accordion:** animate the disclosure content ([ea60825](https://github.com/melon-dog/amami/commit/ea60825dbf71246bd860ab8ab4a8775c537e6ab4b4223d0f71085d5d5e8eba55))
* **home:** align page headers and move Add Account next to the multisig action ([b71245d](https://github.com/melon-dog/amami/commit/b71245dff183799b868a0a98107df1202052075c4a4e8890f52b00a2a3badc77))
* **home:** show full account address in account tiles ([d9001f0](https://github.com/melon-dog/amami/commit/d9001f0a99fff6d5b4547aee0f015df9119265a9ec3375f83e33afdb752898e8))
* **nfts:** reorder drawer sections and expand properties and attributes by default ([26189c3](https://github.com/melon-dog/amami/commit/26189c3c8317ad083e5370d92e8316ae09636366a88940b182c4ab4753c614a1))


### Bug Fixes

* **batch:** align the pending header with the shared filter row ([e320961](https://github.com/melon-dog/amami/commit/e3209619caedea16f04fae700a6e51ef8000b02f9a5ddaf3f7a8588f52f4eaad))
* **security:** harden network and explorer URL handling ([9fbdf5b](https://github.com/melon-dog/amami/commit/9fbdf5b1697300dd0f27f8b65871a887ed1b81e4f851f9a12601a0b24db5c274))


### Refactors

* **batch:** modernize the batch view with the shared account header and text actions ([5deb414](https://github.com/melon-dog/amami/commit/5deb414c183b77d6c18be4ebd56e5f63c3ec8648dffdbce740cd0ed2592a279d))
* **batch:** use the horizontal direction arrow before the recipient ([2e8471e](https://github.com/melon-dog/amami/commit/2e8471ec0d68903cdb9ed5ec8a729e90c2c176c9b888b90977374e6edbd38fde))
* **nfts:** flatten drawer detail sections to match the side view ([c99feaa](https://github.com/melon-dog/amami/commit/c99feaaedc64a5179eb8bc6ca3cef10b1a55d9d849d26604b63840621d33b4a4))
* **nfts:** match the json header with the other section headers ([40f2a30](https://github.com/melon-dog/amami/commit/40f2a30feabd955b2bb426c771581976beb3cf9c826499d4e49a3c15d1b30a8e))
* **ui:** polish the derivation info modal ([db88843](https://github.com/melon-dog/amami/commit/db888430688d62bb82d894fb61853efe3b6f0da245c192e2d8ad96028e09045f))
* **ui:** sharpen drawer hierarchy and standardize capsule typography ([7062205](https://github.com/melon-dog/amami/commit/7062205254dd3f3348f2807a9a4fad96afd59c06ae2e6187a87c073996a007fc))

## [0.7.1](https://github.com/melon-dog/amami/compare/v0.7.0...v0.7.1) (2026-12-11)


### Bug Fixes

* **security:** strengthen external href validation ([6bb3a69](https://github.com/melon-dog/amami/commit/6bb3a69fd0d7d9c9cf49e916caecf082d4b6783ab66282a65db8c62a6229c452))

## [0.7.0](https://github.com/melon-dog/amami/compare/v0.6.1...v0.7.0) (2026-12-11)


### Features

* **account-drawer:** add configurable end to the linear gradient ([accceda](https://github.com/melon-dog/amami/commit/accceda6da524b75070517e19ea20a237755ae3e9e9ca85945bf822a66352ec6))
* **account-drawer:** refresh account header and controls ([a1057d2](https://github.com/melon-dog/amami/commit/a1057d20ece1c4b5dc6d1e4f5c4fcedd464acbdfe53cd383aa2e590a2b0cd08b))
* **accounts:** compact the account list rows ([03cc6fd](https://github.com/melon-dog/amami/commit/03cc6fda76dbe8e2126974a0fd42edf86bcca76f407998f2c9971ab5435b7e67))
* **accounts:** restore NFT previews in the compact account rows ([f50951f](https://github.com/melon-dog/amami/commit/f50951f049741136a88897bcb1f54c6c2e726818a06e1b6edc6989439bc6e75f))
* **account:** use monospace for balances ([c568c9a](https://github.com/melon-dog/amami/commit/c568c9ada8fa35a8e2417f7ae313b42b6c839a9b2582dfebfb2fbf56d899ae05))
* **beacon:** improve signature request review UX ([f84d74b](https://github.com/melon-dog/amami/commit/f84d74b1dbab80546e3cd17c7c394cbf18fad37fe968894dced6041b8ce1fb94))
* **nfts:** progressively upgrade previews up to a per-view image ceiling. ([9676953](https://github.com/melon-dog/amami/commit/9676953eab77f1d482937111418a360853fbf3e513474e1bbf93d1b7e6f687bb))
* **nfts:** replace gallery pagination with progressive infinite scroll ([aa9c5bd](https://github.com/melon-dog/amami/commit/aa9c5bde6733ba29b823f9a96412e6dd3fa1483896e354e764b4ce12fc9d46f3))
* **nfts:** reveal titles on image hover ([914648d](https://github.com/melon-dog/amami/commit/914648daedebff533701729f2a22c1d78282fa5319ac459665c3308be6ee600d))
* **nfts:** subtly round NFT image corners ([6f556be](https://github.com/melon-dog/amami/commit/6f556bea6b291c9ef7d656003699d45e5caa8b2ea03ddc8dcd31d9852f1ae7bb))
* **nfts:** target the artifact when placeholder media cids are detected ([226b7ce](https://github.com/melon-dog/amami/commit/226b7cec7da549ce8ad18ac53a2701cf407e99230ac02389f4777073f1de087e))
* **operations:** redesign shared operation history rows ([473c1b8](https://github.com/melon-dog/amami/commit/473c1b882824aecf7c2ccd9abf84b68c301620273d0759afea5238ac44aecfc4))
* **send:** refine transaction confirmation UI ([c76c000](https://github.com/melon-dog/amami/commit/c76c0001a93843bcc31485777fe358f7875ca183e6881fe488ae38577c0c99fd))
* **send:** show submitted operation progress ([4d4d7aa](https://github.com/melon-dog/amami/commit/4d4d7aab19cba766675c84f4ac46ddb10fa549b8290a6e60af40c67f684ef097))
* **send:** streamline transaction review and form UX ([7eda629](https://github.com/melon-dog/amami/commit/7eda629e25f3c814e558ea8539346004d2459f911d9ef93b70e6621c8619d631))
* **tokens:** share responsive tokens view across pages ([2828f2c](https://github.com/melon-dog/amami/commit/2828f2c34b652ef659f6754385ea444c442222f42fbcd721a42de556df6febcc))


### Bug Fixes

* **account-drawer:** update background styling and offsets ([e06c2f3](https://github.com/melon-dog/amami/commit/e06c2f3277591f8f68c0cf46d44785fbe4954ef5854bebf9adca47b9f2d6aded))
* **accounts:** open NFT drawer from the account tile preview ([792703c](https://github.com/melon-dog/amami/commit/792703c25a14149cfd2a6c080bb58a09eaa00089d71d812d220cd99f65b4a4f1))
* **accounts:** open the account NFTs tab from the tile's more link ([d50bac4](https://github.com/melon-dog/amami/commit/d50bac4e6424056199b17d338b9b1b7f0e02e556b80b51ce2ee5ff3c418d0b81))
* **build:** replace sri plugin with local implementation ([554aa69](https://github.com/melon-dog/amami/commit/554aa6990044fd430804153d1b72eea2db14dff94dee1f895889eae1f150bfb0))
* **deps:** update jsdom to version 31.2.0 ([9dc7640](https://github.com/melon-dog/amami/commit/9dc76400170204e85463599949ee08c0e4c6ca7fe343df2775a4ae3ffc3d9fae))
* **electron:** remove ambiguous quantifiers from legacy backup regex ([91875ce](https://github.com/melon-dog/amami/commit/91875ce266eb17864db462b532155563972ca66af611e6c96801a6590b1189cc))
* **icon:** rename FolderIcon component ([1e72956](https://github.com/melon-dog/amami/commit/1e72956013e73c3c5909469cbc37170c63aea811675af8940d3b731e0abd4fd1))
* **modal:** smooth resizing and preserve Send width ([b33e2ba](https://github.com/melon-dog/amami/commit/b33e2bacc7d311b82c09524e652e1e5650d779e0cb8e355e0649868bf01ab9c6))
* **nfts:** preserve account drawer on browser back ([b9e912c](https://github.com/melon-dog/amami/commit/b9e912c3f1780aba337bc499cabcaa2d3cba35f618b35b3672ec4ba0aea3611e))
* **nfts:** return to account when exiting NFT details ([51017d5](https://github.com/melon-dog/amami/commit/51017d5eec7ae1b735824d40ff79894ea9861a79b5088859a73275e439fd496f))
* **operations:** show eight skeleton rows while loading ([59cd9eb](https://github.com/melon-dog/amami/commit/59cd9ebed617d569ffcf74f309307286c125b97efa3d60b317a7edf49512ae48))
* **pwa:** point manifest to the 512 icon ([2ae9ba2](https://github.com/melon-dog/amami/commit/2ae9ba26cb392989db0b5714eb936145d21f5dc8708f4ceea6e7d22b3ee29fed))
* **tokens:** align drawer rows and refine contract addresses ([8c5513c](https://github.com/melon-dog/amami/commit/8c5513cabe261b4c026e0f6d12914d58adbd023a1ad57cfac5b5ca46e8785d0e))
* **ui:** drop redundant network label and align tests with current styles ([ac8f1e9](https://github.com/melon-dog/amami/commit/ac8f1e9cda6b01a2456384ed8396521392830ce2b959ec9f5946fc5fc73e07ca))
* **ui:** validate external link hrefs against an allow-list of schemes ([3cae5de](https://github.com/melon-dog/amami/commit/3cae5de8458d90563533ff88af59511517098bfa806d89272ab973e2b2361a5e))
* **utils:** block prototype pollution keys in merge and setWith ([7a565d4](https://github.com/melon-dog/amami/commit/7a565d4df6ad508292b52cbea8534a0a951e3b6bd41bddc0e7be4bf8862274af))


### Refactors

* **earn:** align the earn tab with the drawer list style ([4a46810](https://github.com/melon-dog/amami/commit/4a46810e0de80e24c734b4cce0e294084df4dd86f907f57901dbff090879b689))
* **nfts:** load account-tile thumbnails through the shared preview and the ipfs gateway only ([6ee371d](https://github.com/melon-dog/amami/commit/6ee371db88795b3927b3d9bf21f665bbe088bc87be97254cd479962e2e56fbab))

## [0.6.1](https://github.com/melon-dog/amami/compare/v0.6.0...v0.6.1) (2026-12-10)


### Bug Fixes

* **deps:** update @testing-library/user-event, @types/node, jsdom, and bcp-47 dependencies ([9a8c4d7](https://github.com/melon-dog/amami/commit/9a8c4d780ddb0080ae9ebc651909c3d845f27d550b637fd74c680cb312e0fa10))
* **modal:** improve dialog sizing and approver layout ([3daeaf1](https://github.com/melon-dog/amami/commit/3daeaf1db4bed71fd811f69977e3e555caac56b2e9a50b70d99977327a831a11))
* Objktshadownet button ([c6f860b](https://github.com/melon-dog/amami/commit/c6f860b797b3c44e3b6d8dfac8497ae71100fc68a4e12041d64cd8365e02e178))
* **signing:** bind transactions to estimated network ([2d005e8](https://github.com/melon-dog/amami/commit/2d005e885ce63239e08117696fecc1c5157271835de35560ca28411780ad6286))

## [0.6.0](https://github.com/melon-dog/amami/compare/v0.5.0...v0.6.0) (2026-12-10)


### ⚠ BREAKING CHANGES

* **social:** remove the social login feature
* **social:** remove legacy Torus signing and restore paths

### Features

* **accounts:** include the social provider in seed group labels ([f13686a](https://github.com/melon-dog/amami/commit/f13686a4ed05b3838ba2ac464cd4666d3a1441b2ef67f449fa2a67fc91a6d12e))
* **accounts:** order social, normal, ledger and multisig groups ([2495b38](https://github.com/melon-dog/amami/commit/2495b3858040e1865a9b1694b7b003556f34b9eab8c6e0507d759a81ad1d4c57))
* **accounts:** show provider logos and order ledger groups ([00a57eb](https://github.com/melon-dog/amami/commit/00a57eb741ac79a9c65d12f918a2e5d5268b1c94eed02ab9cfb52f9222d42199))
* **amounts:** trim trailing zeros from formatted values ([4f437b4](https://github.com/melon-dog/amami/commit/4f437b4161c2cdeedee96cd08b79db1374c998c7ab7170069485901a3cd67237))
* **amounts:** trim trailing zeros from formatted values ([3535971](https://github.com/melon-dog/amami/commit/35359718a15f1f173c9b2fd0126836fc6d0965937796a0395345702f8ee87cb2))
* **electron:** add Google OAuth loopback sign-in ([9df3d0a](https://github.com/melon-dog/amami/commit/9df3d0a58dd312a6d26729ad4ea3042e29db7630cd50868c63cf983d838fc98a))
* **nfts:** show thumbnail while large media loads ([b487fa7](https://github.com/melon-dog/amami/commit/b487fa7f68f9d8f6a8bd6b4da6f3587b488411f71b3b00a5cee79cbfcd0540c4))
* **onboarding:** add header to connect or create step ([4f6f59a](https://github.com/melon-dog/amami/commit/4f6f59a55ed0d5d6a25342c9bebb4a5f327abdc98a47064277cc9fd0d705d3d5))
* **onboarding:** create social wallets with passphrase verification ([b690934](https://github.com/melon-dog/amami/commit/b6909344cfc0145c3caf46c82b6ca5dc901a5a3ff4fd9fcec7a5cb61f09a2062))
* **onboarding:** link derivation path help to a landing guide ([6c24a05](https://github.com/melon-dog/amami/commit/6c24a059fa98b6df0641d7da60b0b02a98a296f9510de7e890024e6bbea42308))
* **onboarding:** style the create and import account options ([fdb0908](https://github.com/melon-dog/amami/commit/fdb090864d20d26f384be98b02c3b0ac6d4f2d766a836a9c4abf05aa5bb0ae87))
* **onboarding:** support special recovery phrases ([07f9415](https://github.com/melon-dog/amami/commit/07f9415a86374a3264216a3ff691b8e679d79840a49c2224e5d6b76db84fdb8f))
* **onboarding:** verify the social passphrase instead of the social seed ([d900555](https://github.com/melon-dog/amami/commit/d900555a8238a5d505362c40fd3711e9257f130bfff2f12ac7b9d1dfd10d90d6))
* **settings:** move social passphrase actions into a drawer ([1c2ade4](https://github.com/melon-dog/amami/commit/1c2ade40c4bb7905546e303f34cca405d64851f2800d52e5a3f0ed7e0693fbbb))
* **settings:** reveal and change the social passphrase ([b7ef76a](https://github.com/melon-dog/amami/commit/b7ef76a420b8d121e6f4e95e2b574d3b91646d82bedeaa65b1a207382d477329))
* **social-auth:** replace Torus login with deterministic social KDF ([800eafc](https://github.com/melon-dog/amami/commit/800eafc71febd44584abdd0f3489312b832ec3323bbcaaf0929af7943813c837))
* **social:** allow recovering accounts with an existing passphrase ([61f2bbf](https://github.com/melon-dog/amami/commit/61f2bbf64efcb0bc34265a615a0009a713211e1c11ba6528f9de40b0eee1cddc))
* **social:** block provider login when already linked ([155a744](https://github.com/melon-dog/amami/commit/155a7441646fc4bbc580d6e49297d697072647d3511ce0bc8fb79049316d41a2))
* **social:** enable X as the twitter provider ([718193e](https://github.com/melon-dog/amami/commit/718193e1a4b9481930e765cc49f7d4c3a84246fea57c1f7d75b6ff8c045d09c3))
* **social:** generate the social passphrase and remove re-entry ([595871d](https://github.com/melon-dog/amami/commit/595871dc44f1a73445a1702fd319634092d5e6a0d8378e9527f4a6400e5e2abd))
* **social:** hide social login when providers are unavailable ([64c277d](https://github.com/melon-dog/amami/commit/64c277d847dd39c2621f99ebe4ca63c81ba6096a0577944d3d099ba42fc90ada))
* **social:** label Google accounts with their email ([bb2e7d9](https://github.com/melon-dog/amami/commit/bb2e7d90c17445ac6323f19227faf7cdf13abc2985219504d98f59689a30b045))
* **social:** reuse the mnemonic word grid for passphrase recovery ([65236e4](https://github.com/melon-dog/amami/commit/65236e4a781292b2a5d4b856dbe7086a6bbf8d4b96379b572b29c89be82f6a24))
* **social:** show a strength meter for social passphrases ([a7f5433](https://github.com/melon-dog/amami/commit/a7f54330015755d7e62d6114caf2322e23fab3c452b23d00e537f4e48b097fdd))
* **social:** use ten-word generated passphrases ([c8611a4](https://github.com/melon-dog/amami/commit/c8611a46d462b8dd0727d8dbaf41c25c7d2c4cc8cf987c4d0f62eeaa71974f80))
* **state:** store encrypted social passphrase and restore social accounts ([2231d84](https://github.com/melon-dog/amami/commit/2231d846e77a736f0d2eb59215ba30b37ed0737140b9fdd7dc74861718647537))


### Bug Fixes

* **accounts:** store full seed fingerprints and shorten them in the UI ([7ce70d5](https://github.com/melon-dog/amami/commit/7ce70d52cb51e961700778f5573678aef14e1567d268f2d20cedfe24449e36a9))
* **assets:** align pending tab status dot ([6a79d00](https://github.com/melon-dog/amami/commit/6a79d00b6f3f7cce216f15fe55d40c45eded40aacf9484fbb26b229fd3be0431))
* **backup:** accept backups without default account ([735529a](https://github.com/melon-dog/amami/commit/735529a3b6e23887d8039aebcffd06719e8ad521da554bf67c32ed0db5233865))
* **backup:** apply restored backups and reload the app ([1a43ed9](https://github.com/melon-dog/amami/commit/1a43ed99c12ee4b356345d8db8efd6c73f37fed2eda15539a8d9a6046cc162be))
* **backup:** flush persistence before downloading the backup file ([2765001](https://github.com/melon-dog/amami/commit/2765001a5a035805c410c17255839c416ddd9e209a0112a297af8824fa645f7c))
* **batch:** prevent stale estimation and show batch details ([bcebaa5](https://github.com/melon-dog/amami/commit/bcebaa5d6434ef5cc4a7a5a2d4768828580445952de1e8cec3d9eff2faa2c229))
* **beacon:** enforce permissions per account, network and scope ([ac4e4e1](https://github.com/melon-dog/amami/commit/ac4e4e14db9a785bb17772202e8ed5b501b58c461e0900d668f495a720d8766e))
* **beacon:** prevent duplicate sends after dApp notification failure ([319661b](https://github.com/melon-dog/amami/commit/319661be653dd0badfbe81bd46f2e5714ee99bbd941286f89496385ac1e5b528))
* **csv:** reject token rows without a contract ([46cc68d](https://github.com/melon-dog/amami/commit/46cc68d358db6a46160e86a5742d1f0cad335fcc7f1c0edfcbd281886c019ee6))
* **deps:** update electron to 45.6.2 and vite-plugin-minify to 4.0.0 ([d1d7f57](https://github.com/melon-dog/amami/commit/d1d7f57948e9867190b29ab2f3a60bc4a4fbd3b4ad3f6cea83b54e37a8501758))
* **deps:** update react-router to version 8.5.4 ([c0438db](https://github.com/melon-dog/amami/commit/c0438dbb8b42e85c7000a3fa8160f885a8d489090ba2d6e12ef17af9d1e079fa))
* **electron:** harden the social OAuth loopback flow ([0d2a4c7](https://github.com/melon-dog/amami/commit/0d2a4c778d4aa9cfe1b74506e9fa4934e9b9aa5c2e705b967a844ec541da67bb))
* harden signing and prevent empty TzKT filters ([11b222b](https://github.com/melon-dog/amami/commit/11b222bbea1bd9a0275171352ec528caaff7efaf68d5e9cdfac6e2f62a65d05f))
* **icons:** adjust stroke width and update BakerIcon paths ([35ded6a](https://github.com/melon-dog/amami/commit/35ded6a5d00997ac3dc5de503c107cab118aca0d2659dee6f5ab15c8ce90d1a0))
* **multisig:** align reveal estimation with propose batch ([4657acc](https://github.com/melon-dog/amami/commit/4657accdafd35413600b175e7411aa787bcda22cc5f82ea38e8df474337cccb8))
* **multisig:** encode empty big maps in origination storage ([83bc733](https://github.com/melon-dog/amami/commit/83bc733c03d937c0b78dd011cc092d4ba564f7733729dbeab04d802abc1aaa36))
* **multisig:** improve approver selection and account suggestions ([f4f91b6](https://github.com/melon-dog/amami/commit/f4f91b61fd34d141419334e132e76663e428c6a96dbd44851b7b0071630364f2))
* **multisig:** keep sign button visible with advanced settings ([a16ca38](https://github.com/melon-dog/amami/commit/a16ca382dc477ba764fe508045dea307dfde692a0ee6f7cc1d11b13a36bb4662))
* **multisig:** show contract and operations in confirmations ([a9901d9](https://github.com/melon-dog/amami/commit/a9901d95f472f818d65d2e51057352e550bdad8c12f8c7e1d8fa98c444e4639c))
* **multisig:** show received approvals in pending operations ([52ab5d8](https://github.com/melon-dog/amami/commit/52ab5d882ee4b6d7fec3f12d7a6242cda87df4a5ef4a685f7b090af2aea2aa54))
* **multisig:** show unknown token details in pending operations ([06d3b9b](https://github.com/melon-dog/amami/commit/06d3b9bbbf3e512f40a9d2586075dbe0781b8ba531853de4d282f3ba83612b21))
* **nfts:** anchor owned count badge to the NFT image ([13ee149](https://github.com/melon-dog/amami/commit/13ee149959c29418ae2de37fb780da1d53940cd4f5c1e9964c1230d8e1241e27))
* **onboarding:** clarify special phrase provenance warning ([dcb6d2a](https://github.com/melon-dog/amami/commit/dcb6d2a46d11ae102e54a2a27039f9a737f7f1cb746be49b9352f23d1d09e302))
* **onboarding:** ignore stale step changes after closing the modal ([d995382](https://github.com/melon-dog/amami/commit/d995382448ac6387b571710f1932c4ca2f38d4a19da9a33c161475b5d1dddb3d))
* **onboarding:** lock the master password while the social request is pending ([827c9a4](https://github.com/melon-dog/amami/commit/827c9a484e10e3dd34c89d3bf2b1e37931362a7104c1b1335b110a5afd368aa3))
* **onboarding:** normalize custom derivation path before deriving ([b2fd4c9](https://github.com/melon-dog/amami/commit/b2fd4c9dc6ae786cf6c7d485e76f3ae94a79a54a4740ea9243a13ce6ff357e57))
* **onboarding:** require address verification for special phrases ([e293aa8](https://github.com/melon-dog/amami/commit/e293aa8265cd6e9430ff188d74ecd5a2d7f22e643e183d4072d3709255ddbf64))
* **onboarding:** reuse the validated master password for social accounts ([6cf8e10](https://github.com/melon-dog/amami/commit/6cf8e10a7cae44fa2129de3f7abbbcea3ea8764ce8db1786c8f1428b75054996))
* **onboarding:** unify mnemonic index style across seed grids ([e07fda1](https://github.com/melon-dog/amami/commit/e07fda14b9b4c62817294184910d035a6af6069bd540fa222ddd1b61b4dafc39))
* **password:** support secret-key-only wallets and flush changes ([7ee4cd4](https://github.com/melon-dog/amami/commit/7ee4cd4b23088c54d847d4a3f129f98f0b126f32b8673f9945ff55351ade1d0f))
* **restoreMnemonic:** update font style for mnemonic index display ([6da9997](https://github.com/melon-dog/amami/commit/6da9997491e2f11b0e0709da6b8c019ba1d856b1eed89b9b8159c5781a44245c))
* **security:** harden legacy migration and offboarding ([79e60fa](https://github.com/melon-dog/amami/commit/79e60fa1f15d9d9ff476ee2103983be3000df172178554bb77d84b66631eab5a))
* **security:** keep privileged APIs on the wallet origin ([ed613cb](https://github.com/melon-dog/amami/commit/ed613cb135059706fb54efa9afdbab29d2bd820bae170e8441e2e923bce77b07))
* **settings:** clarify the social passphrase backup warning ([4e77843](https://github.com/melon-dog/amami/commit/4e7784344a69f6158073919d6d566f6d8b3e37720ebffcf6df57559c24fff731))
* **settings:** verify the master password before revealing the social passphrase ([75ec922](https://github.com/melon-dog/amami/commit/75ec9226ca1fb20276e95919fd5852fdb1e23a404443ef4a0dff5868cb6d6e99))
* **signing:** verify signer matches the selected account ([1323ffd](https://github.com/melon-dog/amami/commit/1323ffdc334ce160ecefcc0efa4b7be9c9695dc7a135d5e4a748baa237061bd2))
* **social:** align the passphrase word grid with the seed input ([c4f1654](https://github.com/melon-dog/amami/commit/c4f1654363d48ab2dd2a41416090e5476f4fbb78f64dbb873b595e1b0a3e168f))
* **social:** make social passphrase changes atomic ([9f6f014](https://github.com/melon-dog/amami/commit/9f6f014f73bdd4a0fd5616ae4e2a6804d8facee50e0187f2c53c27cfd3c80cb0))
* **state:** backfill social metadata for derived accounts ([9a90ab5](https://github.com/melon-dog/amami/commit/9a90ab5569a098226312ea6f3b144a6b04dfd24186274c7e2868413de0fc9333))
* **state:** clean obsolete multisigs and dependencies on social passphrase change ([f675da6](https://github.com/melon-dog/amami/commit/f675da625b6235488a64aa4607b8bfb0d40633eac266c0f02c9d871a60fef47a))
* **state:** preserve social metadata when deriving accounts ([0453164](https://github.com/melon-dog/amami/commit/04531643f92a241bc716582d1ecd24f3593387c10f6e5fbcbf86ab8c13643d96))
* **state:** re-encrypt secret keys when changing the master password ([17fb54d](https://github.com/melon-dog/amami/commit/17fb54d2fdea9cd0eb42e34579f2a5527e9f13144314cd907b9f350116b74f1c))
* **state:** remove batches when their signer is deleted ([407569e](https://github.com/melon-dog/amami/commit/407569eb3d2ff4a3bdc350818363c4c0e4cf6425e36030c78f09b9329eceb0f3))
* **ui:** clarify account removal off-boarding warnings ([57d4cf8](https://github.com/melon-dog/amami/commit/57d4cf81ce07a125e449dfced5ce7f1e3a6941f67904446cd20dc1289258f4a3))


### Refactors

* **onboarding:** remove derivation path link tooltip ([4c5bd0d](https://github.com/melon-dog/amami/commit/4c5bd0d73fff1e88ffd8a81b1cbf7c82093a4b41f1e60082c1ffb26a1aee6bfb))
* **onboarding:** shorten social passphrase verification copy ([272d640](https://github.com/melon-dog/amami/commit/272d6404b11fa40743012461b9735761a2fd3f16d5f3136d4ed06bf757460765))
* **onboarding:** simplify social passphrase and seed copy ([2c2f18d](https://github.com/melon-dog/amami/commit/2c2f18de154d5095a3b1356111f55c17e83d26651d1de93d23e53bcad1cd7512))
* **settings:** clarify social passphrase change warning ([0cf7aa5](https://github.com/melon-dog/amami/commit/0cf7aa5b870e4fc0af3da142b4e88b7bb61f4b91ead7c6c8313bcee16875896f))
* **settings:** split the social passphrase warning into paragraphs ([7d21eb4](https://github.com/melon-dog/amami/commit/7d21eb47f2a22378d2688fdb6b11ea24d96a4059a7dcc39cfc22113b8485b162))
* **social:** remove legacy Torus signing and restore paths ([b0d590b](https://github.com/melon-dog/amami/commit/b0d590b0a74bdda5cdd2be485146e12ffd863edeaca4e07ad5c84825a8b71dd4))
* **social:** remove the social login feature ([a867d3a](https://github.com/melon-dog/amami/commit/a867d3ad4ffbd1298eb2e915dee95904771c530f4ab27f85e93c4bba8b51dd27))
* **ui:** rename Master Password to Password ([3a01935](https://github.com/melon-dog/amami/commit/3a0193546fe0723e146bcc00e256a216724b42df81aef12ce3591924c585e24b))
* **ui:** use Master Password consistently ([9bb0b56](https://github.com/melon-dog/amami/commit/9bb0b56dd233b866239606a76ee8ab8f15ddba97693ac59d1b8b2d450a6de5ab))

## [0.5.0](https://github.com/melon-dog/amami/compare/v0.4.0...v0.5.0) (2026-12-09)


### Features

* **ui:** redraw icon set with a consistent vector style ([ca55694](https://github.com/melon-dog/amami/commit/ca556948ddd8800688085327afb028b80fc19cf7b4a328f377917ae9ed293d97))


### Bug Fixes

* **forms:** enable submit buttons while typing ([9b454e4](https://github.com/melon-dog/amami/commit/9b454e46e08f1e76cd20621f934aa2fd36e313ed9a496dd821e02cd33c7a8905))
* **ui:** make the account drawer gradient fill the panel ([3c189a0](https://github.com/melon-dog/amami/commit/3c189a0e6a0c99b26bf363a4ff02059c833fdc16367a3504e3c5459e2452d55b))

## [0.4.0](https://github.com/melon-dog/amami/compare/v0.3.0...v0.4.0) (2026-12-08)


### Features

* **dapps:** clarify Beacon pairing flow ([ca0e341](https://github.com/melon-dog/amami/commit/ca0e341cf55caa1f0fd63adbe63ca4c4297ad4f9fc31b110fc4e71cf959e8b5f))
* **dapps:** confirm before removing a dApp. ([d9ed889](https://github.com/melon-dog/amami/commit/d9ed889d6ee43788027c1a2e9d336935e05fdbfe1aad556c797fc1fe921c1bd7))


### Bug Fixes

* **layout:** keep drawer headers clear of native window controls ([528e4d0](https://github.com/melon-dog/amami/commit/528e4d08eada148d75a37042da14ae1352684189ede5e38e0a83afa4b014bea9))
* **ui:** keep toasts above dialogs ([d22a7d0](https://github.com/melon-dog/amami/commit/d22a7d06e3dab1b7ac4ed59550b1621784ee98b642ecaa3e1e664f2ce4c4a7b6))
* **ui:** show pointer cursor on all buttons ([1549f9d](https://github.com/melon-dog/amami/commit/1549f9d1f56da8fd4c1f6c7db755d46b86a8c66bfa506d2caf04326334e177c4))
* **ui:** use the default cursor for disabled controls ([7181e4e](https://github.com/melon-dog/amami/commit/7181e4e66600ae262ad69acd99947a37f80c427862ed9b7ac431ce9c584098ef))

## [0.3.0](https://github.com/melon-dog/amami/compare/v0.2.0...v0.3.0) (2026-12-08)


### Features

* **accounts:** add hidden accounts ([591f2ef](https://github.com/melon-dog/amami/commit/591f2ef3eba098a957f4a8e768a1628bd2ffa7d1d3d121006c9163ca703c4efc))
* **accounts:** compact selector names and balances ([256f039](https://github.com/melon-dog/amami/commit/256f0397cf7062e204cc5ad3a8fe128d050d08ec3a9798fbc8d2c7c03e7d732c))
* **accounts:** truncate account names in pills ([cb6e2c7](https://github.com/melon-dog/amami/commit/cb6e2c780f0ca1c20a3fc18f63f45a6cbd10018ca729dc08dfe6c67d1baf3c79))
* **beacon:** redesign dapp connection request ([f028012](https://github.com/melon-dog/amami/commit/f0280127653b8b0e97f61ec0808dd0d3fd131259a429e78fd6a1449f996db3aa))


### Bug Fixes

* **beacon:** keep account selector visible in request modal ([638f11d](https://github.com/melon-dog/amami/commit/638f11d9074885896edb6fcb4206cc66faba5934a7867274e6a31d9908473fe4))
* **motion:** avoid replaying entrance animations when toggling the setting. ([4655ff1](https://github.com/melon-dog/amami/commit/4655ff111ee719b136d6f0b3b3baff9d4f273d6d713efdce421f1762a7661913))

## [0.2.0](https://github.com/melon-dog/amami/compare/v0.1.1...v0.2.0) (2026-12-08)


### Features

* **agents:** add motion preference handling for reduced motion CSS ([13b6300](https://github.com/melon-dog/amami/commit/13b6300da3e68c88a40d6e4a41531916a6ee3519e15ea219170c2534b1e10c01))
* **batch:** add CSV file specs page ([abc1595](https://github.com/melon-dog/amami/commit/abc15955be983d2afa06eeb75e038056e08ccb8f649824118a63b5c1db9ce56b))
* **settings:** add preferences drawer with app options ([f6298ec](https://github.com/melon-dog/amami/commit/f6298ec4c70a53e476516b54a33f04f45d7257885c955b0ed5d9785708c97f34))
* **sidebar:** animate menu item hover ([73c49cf](https://github.com/melon-dog/amami/commit/73c49cfa4489ca6605057ef0b49cfb4a51041164f5c4bbe8802c59b37734e23f))
* **ui:** animate disclosures and simplify sidebar ([9c7705d](https://github.com/melon-dog/amami/commit/9c7705d600b4f9fa1d546d2bf3b8f3b8212599ffe1687aaaa49d18f0ae02c7aa))


### Bug Fixes

* **account-tile:** remove hover outline instantly ([462031a](https://github.com/melon-dog/amami/commit/462031a4b87a51d6b33c35fdf6f594dd8173edaecbeeead59657bed6ae5fcf13))
* **config:** disable bundler timings checks in rolldownOptions ([ad38cfa](https://github.com/melon-dog/amami/commit/ad38cfac4686d43ec1d237cbb431692e7eb51643e90c9a59af0fbf8e03da8243))
* **dependencies:** update eslint-plugin-better-tailwindcss to version 4.12.0 ([ab469d1](https://github.com/melon-dog/amami/commit/ab469d18e2352906fbfb88e90cac1fbd44666fa40623b780b0ff5f20866e7a9a))
* **electron:** disable spellchecker ([d55b1a8](https://github.com/melon-dog/amami/commit/d55b1a8fc985d2327b56da43054495bedd721b4a19bb7cb42b9e9e9d4decfd20))
* **fonts:** self-host source code pro ([1957158](https://github.com/melon-dog/amami/commit/1957158fc009e285ef1ff628a01019692904f95f073da5591d7acb205674c2c3))
* **layout:** add spacing between page header and native window controls ([cdb9175](https://github.com/melon-dog/amami/commit/cdb917540e26531b155ce953d8ec6a45dc3e2eb56a4d02844c897f7dfaa0b905))
* **layout:** align sidebar and page header dividers ([5958f3f](https://github.com/melon-dog/amami/commit/5958f3f60c9fcf3d6d1ad5e5772af853d55597cc5181f46afe04734848820eb5))
* **nfts:** show account drawer grid images like the gallery ([31336e6](https://github.com/melon-dog/amami/commit/31336e66363e01856521ad7b4fc2c8054ebfd958a6c34f27b01f3daa7fc118be))
* **skeleton:** stop pulse when reduced motion is enabled ([4f24dab](https://github.com/melon-dog/amami/commit/4f24dabcaeafdd15ba2a7abb8d575db186ffd10ece56ba7fe7a3f3ec5f2154af))
* **ui:** stop overlay close flicker ([a8940de](https://github.com/melon-dog/amami/commit/a8940deb13531569c3e72af407e5223239a3a67d78e30fda1f7e9f8069a0a5b4))
* **update:** restyle update app button ([d978d80](https://github.com/melon-dog/amami/commit/d978d809cebe070ab083320902109d8683e4a3e0f0bebeab27ab66530e028bc0))
* **wallet:** update iconUrl for WalletClient initialization ([2957ac3](https://github.com/melon-dog/amami/commit/2957ac31f61a7621638d1e736bd9949d8a7dbb695c4697f50fb788b3752ece29))


### Performance Improvements

* **address-pill:** move hover styling to css ([3b07018](https://github.com/melon-dog/amami/commit/3b070186d3eb8465a2c8468fe882867c0462206377293108b9a7d36272ea285b))

## [0.1.1](https://github.com/melon-dog/amami/compare/v0.1.0...v0.1.1) (2026-12-07)


### Bug Fixes

* **onboarding:** let seed words grow and use monospace ([e040ad6](https://github.com/melon-dog/amami/commit/e040ad619325edee1c5894fa9edbe056bc65c91a8a20d0de2d66b14832c6de20))

## [0.1.0](https://github.com/melon-dog/amami/compare/v0.0.1...v0.1.0) (2026-12-07)


### Features

* **web:** expand the landing with wallet preview, features and footer ([da34808](https://github.com/melon-dog/amami/commit/da348085d0a21ccb90d292e8322335e6e5f1062af72adfc7fa169ae1342e3527))


### Bug Fixes

* **onboarding:** prevent seed word truncation in mnemonic importer ([07d5873](https://github.com/melon-dog/amami/commit/07d5873b0c8858a24864eb54e5aea5389eb483b1c1eeaf73491cbb01fe01c922))
* **ui:** honor closeOnInteractOutside in dialog and drawer positioners ([4c5cd4f](https://github.com/melon-dog/amami/commit/4c5cd4f1e8fe8844d11b2f90a6296307c4dc0ac2568e50e154cf85db0ee9b08d))
* **web:** remove unused FONT_LICENSE_URL import from LandingView ([df4f180](https://github.com/melon-dog/amami/commit/df4f180778b22ea132827344848946cddda58b9d3a54fc5a7ca7ef8a6786221d))


### Performance Improvements

* **web:** minify the landing HTML output ([8dc696f](https://github.com/melon-dog/amami/commit/8dc696f3aad7d00ba92c6cc338518e03251eefff06711e20d8cd17b35830c7b3))

## 0.0.1 (2026-12-07)


### Features

* initial public release
