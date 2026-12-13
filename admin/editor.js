import CMS from '@sveltia/cms'
import { config } from './config.js'
import { enhanceWriting } from './writing.js'

CMS.registerEventListener({
  name: 'preSave',
  handler({ entry }) {
    if (!entry.get('newRecord') && entry.get('slug') !== entry.getIn(['data', 'abbrlink'])) {
      throw new Error(`请将固定链接恢复为 ${entry.get('slug')}，以保留原网址。`)
    }
  },
})

CMS.init({ config }).then(enhanceWriting)
