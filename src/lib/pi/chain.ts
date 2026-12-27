import { Asset, Horizon, Keypair, Memo, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import type { PaymentDTO, PiChain, PiNetworkName } from "./types";

// Pi's chain runs Stellar's software, so Stellar's library can sign and send on it.
const HORIZON: Record<PiNetworkName, string> = {
  "Pi Testnet": "https://api.testnet.minepi.com",
  "Pi Network": "https://api.mainnet.minepi.com",
};

export function piChain(walletSeed: string | undefined): PiChain {
  function wallet(payment: PaymentDTO) {
    if (!walletSeed) throw new Error("The app wallet is not set up (PI_WALLET_SEED)");
    const keypair = Keypair.fromSecret(walletSeed);
    if (payment.from_address !== keypair.publicKey()) {
      throw new Error("This payment is not from the app wallet in PI_WALLET_SEED");
    }
    return { keypair, horizon: new Horizon.Server(HORIZON[payment.network]) };
  }

  return {
    async findSent(payment) {
      const { horizon } = wallet(payment);
      const recent = await horizon
        .transactions()
        .forAccount(payment.from_address)
        .order("desc")
        .limit(100)
        .call();
      const sent = recent.records.find(
        (tx) => tx.successful && tx.memo_type === "text" && tx.memo === payment.identifier,
      );
      return sent?.hash ?? null;
    },

    async send(payment) {
      const { keypair, horizon } = wallet(payment);
      const account = await horizon.loadAccount(keypair.publicKey());
      const tx = new TransactionBuilder(account, {
        fee: String(await horizon.fetchBaseFee()),
        networkPassphrase: payment.network,
        timebounds: await horizon.fetchTimebounds(180),
      })
        .addOperation(
          Operation.payment({
            destination: payment.to_address,
            asset: Asset.native(),
            amount: String(payment.amount),
          }),
        )
        .addMemo(Memo.text(payment.identifier))
        .build();
      tx.sign(keypair);
      const result = await horizon.submitTransaction(tx);
      return result.hash;
    },
  };
}
