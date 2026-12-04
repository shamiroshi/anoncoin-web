import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Explorer } from './pages/Explorer'
import { BlockPage } from './pages/BlockPage'
import { TxPage } from './pages/TxPage'
import { AddressPage } from './pages/AddressPage'
import { Mining } from './pages/Mining'
import { Downloads } from './pages/Downloads'
import { Network } from './pages/Network'
import { Faq } from './pages/Faq'
import { NotFound } from './pages/NotFound'
import { DocsLayout } from './pages/docs/DocsLayout'
import { DocsOverview } from './pages/docs/Overview'
import { DocsInstall } from './pages/docs/Install'
import { DocsRunNode } from './pages/docs/RunNode'
import { DocsWallet } from './pages/docs/Wallet'
import { DocsMining } from './pages/docs/MiningGuide'
import { DocsProtocol } from './pages/docs/Protocol'
import { DocsRpc } from './pages/docs/Rpc'
import { DocsExplorerApi } from './pages/docs/ExplorerApi'
import { DocsTroubleshooting } from './pages/docs/Troubleshooting'
import { DocsGlossary } from './pages/docs/Glossary'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/explorer" element={<Explorer />} />
        <Route path="/explorer/block/:id" element={<BlockPage />} />
        <Route path="/explorer/tx/:id" element={<TxPage />} />
        <Route path="/explorer/address/:id" element={<AddressPage />} />
        <Route path="/mining" element={<Mining />} />
        <Route path="/downloads" element={<Downloads />} />
        <Route path="/network" element={<Network />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/docs" element={<DocsLayout />}>
          <Route index element={<DocsOverview />} />
          <Route path="install" element={<DocsInstall />} />
          <Route path="node" element={<DocsRunNode />} />
          <Route path="wallet" element={<DocsWallet />} />
          <Route path="mining" element={<DocsMining />} />
          <Route path="protocol" element={<DocsProtocol />} />
          <Route path="rpc" element={<DocsRpc />} />
          <Route path="api" element={<DocsExplorerApi />} />
          <Route path="troubleshooting" element={<DocsTroubleshooting />} />
          <Route path="glossary" element={<DocsGlossary />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
