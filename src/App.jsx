import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { Connection,Keypair,VersionedTransaction } from '@solana/web3.js'

import { bs58 } from '@project-serum/anchor/dist/cjs/utils/bytes'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import axios from 'axios'
import { set } from '@project-serum/anchor/dist/cjs/utils/features'
import { ConnectionProvider,WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { WalletDisconnectButton } from '@solana/wallet-adapter-react-ui'
function App() {
  
  return (
    <>
    <ConnectionProvider endpoint={"https://api.devnet.solana.com"}>
            <WalletProvider wallets={[]} autoConnect>
                <WalletModalProvider>
                    <WalletMultiButton />
                    <WalletDisconnectButton />
                    <Swap/>
                </WalletModalProvider>
            </WalletProvider> 
        </ConnectionProvider>
    </>
  )

}

function Swap(){
  const [isloading,setloading]=useState(false);
  const {connection}=useConnection();
  const [quoet,setquoet]=useState(null)
  const wallet=useWallet();

  async function swapdex(){
    if (!wallet.publicKey) {
      console.log("Wallet not connected!");
      return;
    }

    const response=await axios.get("https://quote-api.jup.ag/v6/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=100000000&slippageBps=50");
    const quoteResponse=response.data;
    setloading(true);
    console.log(quoteResponse);
    setquoet(quoteResponse);
 
    try {
      const {data:{swapTransaction}}=await axios.post('https://quote-api.jup.ag/v6/swap', {
        quoteResponse,
        userPublicKey: wallet.publicKey.toString(),
      });

      console.log("swap transaction");
      const swapTransactionBuf=Buffer.from(swapTransaction,'base64');
      let transaction=VersionedTransaction.deserialize(swapTransactionBuf);
      transaction = await wallet.signTransaction(transaction);
      console.log(transaction);

      const latestblock=await connection.getLatestBlockhash();
      const rawTranaction=transaction.serialize();
      const txid=await  connection.sendRawTransaction(rawTranaction,{
        skipPreflight:true,
        maxRetries:2
      });

      await connection.confirmTransaction({
        blockhash:latestblock.blockhash,
        lastValidBlockHeight:latestblock.lastValidBlockHeight,
        signature:txid
      });
    } catch(e) {
      console.log(e);
    } finally {
      setloading(false);
    }
  }

  return(
    <>
      <button onClick={swapdex}>Swap</button>
      {isloading ? <div>isLoading...</div> : <div>{quoet?.inAmount}</div>}
      {isloading ? <div>isLoading...</div> : <div>{quoet?.outAmount}</div>}
    </>
  )
}

export default App
