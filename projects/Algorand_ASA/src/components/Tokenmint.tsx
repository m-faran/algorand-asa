// src/components/Tokenmint.tsx
import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { useWallet } from '@txnlab/use-wallet-react'
import { useSnackbar } from 'notistack'
import { useState } from 'react'
import { getAlgodConfigFromViteEnvironment } from '../utils/network/getAlgoClientConfigs'

interface TokenmintInterface {
  openModal: boolean
  setModalState: (value: boolean) => void
}

const Tokenmint = ({ openModal, setModalState }: TokenmintInterface) => {
  const [loading, setLoading] = useState<boolean>(false)
  const [assetName, setAssetName] = useState<string>('')
  const [unitName, setUnitName] = useState<string>('')
  const [totalSupply, setTotalSupply] = useState<string>('') // input as string, convert later
  const [decimals, setDecimals] = useState<string>('0')

  const algodConfig = getAlgodConfigFromViteEnvironment()
  const algorand = AlgorandClient.fromConfig({ algodConfig })

  const { enqueueSnackbar } = useSnackbar()
  const { transactionSigner, activeAddress } = useWallet()

  const handleMintToken = async () => {
    setLoading(true)

    if (!transactionSigner || !activeAddress) {
      enqueueSnackbar('Please connect wallet first', { variant: 'warning' })
      setLoading(false)
      return
    }

    if (!assetName || !unitName || !totalSupply) {
      enqueueSnackbar('Please fill in all fields', { variant: 'warning' })
      setLoading(false)
      return
    }

    try {
      enqueueSnackbar('Creating token on TestNet...', { variant: 'info' })

      // Convert inputs
      const totalBig = BigInt(totalSupply)
      const decimalsBig = BigInt(decimals)

      // On-chain supply = total * 10^decimals
      const onChainTotal = totalBig * 10n ** decimalsBig

      const createResult = await algorand.send.assetCreate({
        sender: activeAddress,
        signer: transactionSigner,
        total: onChainTotal,
        decimals: Number(decimalsBig),
        assetName,
        unitName,
        defaultFrozen: false,
      })

      enqueueSnackbar(
        `Token created successfully! TxID: ${createResult.txIds[0]}`,
        { variant: 'success' }
      )

      // reset form
      setAssetName('')
      setUnitName('')
      setTotalSupply('')
      setDecimals('0')
    } catch (e) {
      console.error(e)
      enqueueSnackbar('Failed to create token', { variant: 'error' })
    }

    setLoading(false)
  }

  return (
    <dialog
      id="tokenmint_modal"
      className={`modal ${openModal ? 'modal-open' : ''} bg-slate-200`}
    >
      <form method="dialog" className="modal-box">
        <h3 className="font-bold text-lg">Mint a Fungible Token (ASA)</h3>
        <br />

        <input
          type="text"
          placeholder="Asset Name (e.g. MasterPass Token)"
          className="input input-bordered w-full mb-3"
          value={assetName}
          onChange={(e) => setAssetName(e.target.value)}
        />

        <input
          type="text"
          placeholder="Unit Name (e.g. MPT)"
          className="input input-bordered w-full mb-3"
          value={unitName}
          onChange={(e) => setUnitName(e.target.value)}
        />

        <input
          type="number"
          placeholder="Total Supply"
          className="input input-bordered w-full mb-3"
          value={totalSupply}
          onChange={(e) => setTotalSupply(e.target.value)}
        />

        <input
          type="number"
          placeholder="Decimals (0 for whole tokens)"
          className="input input-bordered w-full mb-3"
          value={decimals}
          onChange={(e) => setDecimals(e.target.value)}
        />

        <div className="modal-action">
          <button className="btn" onClick={() => setModalState(!openModal)}>
            Close
          </button>
          <button
            type="button"
            className={`btn ${assetName && unitName && totalSupply ? '' : 'btn-disabled'}`}
            onClick={handleMintToken}
          >
            {loading ? <span className="loading loading-spinner" /> : 'Mint Token'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default Tokenmint
