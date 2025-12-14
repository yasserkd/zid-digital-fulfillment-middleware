// Comment: BaseAdapter provides a minimal interface for pluggable destination adapters
class BaseAdapter {
  async authenticate() { throw new Error('Not implemented'); }
  async grantAccess(/* payload */) { throw new Error('Not implemented'); }
}

module.exports = BaseAdapter;
