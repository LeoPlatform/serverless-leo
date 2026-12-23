const fs = require('fs-extra')
const { expect } = require('chai')
const utils = require('../../../lib/utils')

describe('utils', () => {
  const replaceDir = 'test/lib/utils/testdir'
  const testFilePath = 'test/lib/utils/testfile'
  after(() => {
    fs.removeSync(testFilePath)
    fs.removeSync(replaceDir)
  })
  it('replaces text pairs in files', () => {
    // Arrage
    fs.writeFileSync(testFilePath, 'Hey TOKEN_REPLACE, TOKEN2_REPLACE! Can I replace TOKEN_REPLACE again?')
    // Act
    utils.replaceTextPairsInFile(testFilePath, [
      ['TOKEN_REPLACE', 'there'],
      ['TOKEN2_REPLACE', 'friend']
    ])
    // Assert
    const content = fs.readFileSync(testFilePath, { encoding: 'utf8' })
    expect(content).to.be.string('Hey there, friend! Can I replace there again?')
  })
  it('replaces renames tokens in filenames recursively', () => {
    // Arrange
    const replaceToken = 'TOKEN_REPLACE'
    const tokenSubstitute = 'hello'
    const replaceSubDir = replaceDir + '/subdir'
    const templateFileA = replaceDir + `/${replaceToken}-world-a.js`
    const templateFileB = replaceDir + `/${replaceToken}-world-b.js`
    const subTemplateFileA = replaceSubDir + `/${replaceToken}-bar-a.js`
    const subTemplateFileB = replaceSubDir + `/${replaceToken}-bar-b.js`
    fs.mkdirSync(replaceDir, { recursive: true })
    fs.mkdirSync(replaceSubDir, { recursive: true })
    fs.writeFileSync(templateFileA, `Filename should not contain ${replaceToken}`)
    fs.writeFileSync(templateFileB, `Filename should not contain ${replaceToken}`)
    fs.writeFileSync(subTemplateFileA, `Filename should not contain ${replaceToken}`)
    fs.writeFileSync(subTemplateFileB, `Filename should not contain ${replaceToken}`)

    // Act
    utils.renameFilesInFolder(replaceDir, replaceToken, tokenSubstitute)

    // Assert
    let originalsExist = fs.existsSync(templateFileA)
    originalsExist = originalsExist && fs.existsSync(templateFileB)
    originalsExist = originalsExist && fs.existsSync(subTemplateFileA)
    originalsExist = originalsExist && fs.existsSync(subTemplateFileB)
    expect(originalsExist, 'The Original Files were not replaced!!').to.be.equal(false)

    let replacedExist = fs.existsSync(templateFileA.replace(replaceToken, tokenSubstitute))
    replacedExist = replacedExist && fs.existsSync(templateFileB.replace(replaceToken, tokenSubstitute))
    replacedExist = replacedExist && fs.existsSync(subTemplateFileA.replace(replaceToken, tokenSubstitute))
    replacedExist = replacedExist && fs.existsSync(subTemplateFileB.replace(replaceToken, tokenSubstitute))
    expect(replacedExist, 'The Files were not replaced!!').to.be.equal(true)
  })

  describe('awsClientConfig', () => {
    it('uses getAwsSdkV3Config when the framework provides it (osls v4)', async () => {
      const provider = {
        getAwsSdkV3Config: async (overrides) => ({ region: 'us-west-2', credentials: 'from-osls', ...overrides })
      }
      expect(await utils.awsClientConfig(provider)).to.deep.equal({ region: 'us-west-2', credentials: 'from-osls' })
      expect(await utils.awsClientConfig(provider, { region: 'eu-west-1' })).to.deep.equal({ region: 'eu-west-1', credentials: 'from-osls' })
    })
    it('fails with a clear message on frameworks older than osls v4', async () => {
      const provider = { getRegion: () => 'us-east-1', getProfile: () => 'my-profile' }
      let error
      try {
        await utils.awsClientConfig(provider)
      } catch (e) {
        error = e
      }
      expect(error && error.message).to.include('requires osls 4')
    })
  })

  describe('fetchAll', () => {
    it('merges paged results', async () => {
      const pages = {
        undefined: { Exports: [{ Name: 'a' }], NextToken: 'next' },
        next: { Exports: [{ Name: 'b' }] }
      }
      const result = await utils.fetchAll(async (token) => pages[token])
      expect(result).to.deep.equal({ Exports: [{ Name: 'a' }, { Name: 'b' }] })
    })
  })
})
