# Escrowa Testnet E2E Evidence

Run date: 2026-12-21
Network: Stellar testnet
Command: `bash scripts/e2e-testnet.sh`

- Contract: `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`
- Token: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` (native XLM SAC)
- Result: **21/21 assertions passed; all four paths passed**
- Deals created by this run: 2 (happy), 3 (timeout), 4 (refund), 5 (dispute)
- Note: deal 1 was a cancelled create/cancel probe created before this run.

```text
Escrowa testnet e2e
network:        testnet
contract:       CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV
token:          CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC (native XLM SAC)
seller:         GBQKFXBIP2WTOCYQUTXLUCZHLN7CRMAA2VDM3VILYTFVD4UBHQICTFIX (e2e-seller)
buyer:          GAMM3ZPKK2FNAYTFSE2OUB3JFKKYLZ56C2ZZBRYP63ME7UBLAZVFXDJW (e2e-buyer)
arbiter:        GDOPBURXFQHM56AY3S5UF5REMLI3WQ46XITJIW7N2NCFSWULFFTTLWUE (e2e-arbiter)
fee_recipient:  GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS
amount:         100000000 stroops (10 XLM); fee: 1000000 stroops (100 bps)
windows:        60s; timeout wait: 70s

=== Path A: happy path (create -> fund -> ship -> confirm) ===
  create_deal            76143aae8cf8535d7144c62c8523bad9af5b5c26bf598eccb07b44afac0e3844
                         https://stellar.expert/explorer/testnet/tx/76143aae8cf8535d7144c62c8523bad9af5b5c26bf598eccb07b44afac0e3844
  fund_deal              c7a65103c1fe9c5f8d05a8c1560a79bda85809920e49ba7ff5342a32c9790317
                         https://stellar.expert/explorer/testnet/tx/c7a65103c1fe9c5f8d05a8c1560a79bda85809920e49ba7ff5342a32c9790317
  mark_shipped           e1ebb9136d9036719c8156eedc442a049f8dc50e42d4f505ca4abbac7fad0188
                         https://stellar.expert/explorer/testnet/tx/e1ebb9136d9036719c8156eedc442a049f8dc50e42d4f505ca4abbac7fad0188
  confirm_delivery       a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6
                         https://stellar.expert/explorer/testnet/tx/a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6
  deal_id: 2; status: Released
  seller delta: 85172735; buyer delta: -105084130; fee_recipient delta: 1000000; contract delta: 0
  PASS  happy status                       Released
  PASS  happy seller delta                 85172735
  PASS  happy fee recipient delta          1000000
  PASS  happy buyer delta                  -105084130
  PASS  happy contract balance delta       0

=== Path B: timeout claim (create -> fund -> ship -> wait -> claim_after_timeout) ===
  create_deal            bdfb514b8cfbe592617fd9d4fb12b7290a61cfa0406e25783654de68d7b908f6
                         https://stellar.expert/explorer/testnet/tx/bdfb514b8cfbe592617fd9d4fb12b7290a61cfa0406e25783654de68d7b908f6
  fund_deal              24904486a7cbfb1abe7980d6d763cd2d488b7f7461ca9bd6664bca1c1c4eaa20
                         https://stellar.expert/explorer/testnet/tx/24904486a7cbfb1abe7980d6d763cd2d488b7f7461ca9bd6664bca1c1c4eaa20
  mark_shipped           40e59fc6f9da096caa12f427c64c1db163627d27f53da9bfec21c6e25bc816cc
                         https://stellar.expert/explorer/testnet/tx/40e59fc6f9da096caa12f427c64c1db163627d27f53da9bfec21c6e25bc816cc
  waiting 70s for confirm window to expire...
  claim_after_timeout    b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb
                         https://stellar.expert/explorer/testnet/tx/b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb
  deal_id: 3; status: Released
  seller delta: 85075950; buyer delta: -101204564; fee_recipient delta: 1000000; contract delta: 0
  PASS  timeout status                     Released
  PASS  timeout seller delta               85075950
  PASS  timeout fee recipient delta        1000000
  PASS  timeout buyer delta                -101204564
  PASS  timeout contract balance delta     0

=== Path C: refund (create -> fund -> wait -> refund_unshipped) ===
  create_deal            8aa33afe9f2237c7ea898b81322c64e6592b425894d868810e9ab6d3e8d4feb8
                         https://stellar.expert/explorer/testnet/tx/8aa33afe9f2237c7ea898b81322c64e6592b425894d868810e9ab6d3e8d4feb8
  fund_deal              f88b6890633c6e4c1fdafab6dfcda9b1c23002a6b12b1e13689c827c29f63f8a
                         https://stellar.expert/explorer/testnet/tx/f88b6890633c6e4c1fdafab6dfcda9b1c23002a6b12b1e13689c827c29f63f8a
  waiting 70s for ship window to expire...
  refund_unshipped       1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68
                         https://stellar.expert/explorer/testnet/tx/1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68
  deal_id: 4; status: Refunded
  seller delta: -13923131; buyer delta: -1214321; fee_recipient delta: 0; contract delta: 0
  PASS  refund status                      Refunded
  PASS  refund seller delta                -13923131
  PASS  refund fee recipient delta         0
  PASS  refund buyer delta                 -1214321
  PASS  refund contract balance delta      0

=== Path D: dispute (create -> fund -> ship -> open_dispute -> resolve) ===
  create_deal            c46f49dd66044cea9cebe2bac4c448026792e39dbf8ed3cfd1e6366934780fa0
                         https://stellar.expert/explorer/testnet/tx/c46f49dd66044cea9cebe2bac4c448026792e39dbf8ed3cfd1e6366934780fa0
  fund_deal              f8758be40a61c4f36f4be6e4cf7997d80d72c3c43c4256ebdbcb630e1278b235
                         https://stellar.expert/explorer/testnet/tx/f8758be40a61c4f36f4be6e4cf7997d80d72c3c43c4256ebdbcb630e1278b235
  mark_shipped           cbfe2657a9994ebd046b0876c40e8bdae53fe8355e97f01298bb23881e120778
                         https://stellar.expert/explorer/testnet/tx/cbfe2657a9994ebd046b0876c40e8bdae53fe8355e97f01298bb23881e120778
  open_dispute           4b616a0017cd5aabd52979a4a18f852afa3566b612652e437e3bebe32f189d32
                         https://stellar.expert/explorer/testnet/tx/4b616a0017cd5aabd52979a4a18f852afa3566b612652e437e3bebe32f189d32
  resolve                5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8
                         https://stellar.expert/explorer/testnet/tx/5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8
  deal_id: 5; status: Resolved
  seller delta: 85243524; buyer delta: -101209985; arbiter delta: -11491; fee_recipient delta: 1000000; contract delta: 0
  PASS  dispute status                     Resolved
  PASS  dispute seller delta               85243524
  PASS  dispute fee recipient delta        1000000
  PASS  dispute buyer delta                -101209985
  PASS  dispute arbiter delta              -11491
  PASS  dispute contract balance delta     0

=== Summary ===
deals: A=2 B=3 C=4 D=5
assertions passed: 21; failed: 0
ALL E2E PATHS PASSED
```

The assertions subtract each source account's actual transaction fee (fetched
from `stellar tx fetch fee`) from the expected XLM delta. The fee recipient
pays no transaction fees in these flows, so its 1% delta is exact.
