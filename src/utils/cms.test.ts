import { describe, expect, it, vi } from 'vitest';

import { LangCode } from '@/i18n/config';
import { Category, StructuredContent } from '@/types/cms-content';
import { type ContentType } from '@/types/cms-navigation';

import {
  getAcceptLanguageHeader,
  getContentSegments,
  getContentType,
  getDocuments,
  getImage,
  getIngress,
  getKeywords,
  getLinks,
  getTitle,
} from './cms';

const CONTENT_STRUCTURE_IDS: Partial<Record<ContentType, number>> = { article: 101, news: 102, studyProgram: 103 };

vi.mock('@/services/navigation-loader', () => ({
  getContentStructureId: (type: ContentType) => CONTENT_STRUCTURE_IDS[type],
}));

const createTestData = (title: string, keywords?: Category[]) => {
  const structuredContent: StructuredContent = {
    title,
    contentFields: [],
    contentStructureId: 0,
    taxonomyCategoryBriefs: keywords?.map((keyword) => ({
      taxonomyCategoryName: keyword.name,
      taxonomyCategoryId: keyword.id,
      embeddedTaxonomyCategory: {
        name_i18n: keyword.name_i18n,
        type: keyword.type,
      },
    })),
  };
  const api = {
    get() {
      return structuredContent;
    },
    addIngress(ingress: string) {
      structuredContent.contentFields?.push({
        contentFieldValue: { data: ingress },
        dataType: 'string',
        inputControl: 'text',
        label: 'ingress',
        name: 'ingress',
        fieldReference: 'ingress',
        nestedContentFields: [],
        repeatable: false,
      });
      return api;
    },
    addImage(image: string) {
      structuredContent.contentFields?.push({
        contentFieldValue: {
          image: {
            contentType: 'Document',
            contentUrl: `/test/path/${image}`,
            description: '',
            encodingFormat: 'image/jpeg',
            fileExtension: 'jpg',
            id: 32430,
            sizeInBytes: 3414318,
            title: image,
          },
        },
        dataType: 'image',
        label: 'image',
        name: 'image',
        fieldReference: 'image',
        nestedContentFields: [],
        repeatable: false,
      });
      return api;
    },
    addContent(content: string) {
      structuredContent.contentFields?.push({
        contentFieldValue: { data: content },
        dataType: 'string',
        inputControl: 'text',
        label: 'content',
        name: 'content',
        fieldReference: 'content',
        nestedContentFields: [],
        repeatable: false,
      });
      return api;
    },
    addLink(text: string, url: string | undefined) {
      const link = {
        contentFieldValue: {},
        dataType: '',
        label: 'link',
        name: 'link',
        fieldReference: 'link',
        nestedContentFields: [
          {
            contentFieldValue: { data: text },
            dataType: 'string',
            label: 'linktext',
            name: 'linktext',
            fieldReference: 'linktext',
            nestedContentFields: [],
            repeatable: false,
          },
        ],
        repeatable: true,
      };

      if (url !== undefined) {
        link.nestedContentFields.push({
          contentFieldValue: { data: url },
          dataType: 'string',
          label: 'linkurl',
          name: 'linkurl',
          fieldReference: 'linkurl',
          nestedContentFields: [],
          repeatable: false,
        });
      }
      structuredContent.contentFields?.push(link);
      return api;
    },

    addDocument(document: string) {
      structuredContent.contentFields?.push({
        contentFieldValue: {
          document: {
            contentType: 'Document',
            contentUrl: `/test/path/${document}`,
            description: '',
            encodingFormat: 'application/pdf',
            fileExtension: 'pdf',
            id: 32430,
            sizeInBytes: 3414318,
            title: document,
          },
        },
        dataType: 'document',
        label: 'document',
        name: 'document',
        fieldReference: 'document',
        nestedContentFields: [],
        repeatable: true,
      });
      return api;
    },
  };
  return api;
};

describe('CMS utils', () => {
  describe('getContentType', () => {
    it.each([
      ['article', 101, 'article'],
      ['news', 102, 'news'],
      ['study program', 103, 'studyProgram'],
      ['unknown structure', 999, 'article'],
      ['missing structure', undefined, 'article'],
    ] as const)('should tell the type of %s content', (_, contentStructureId, expected) => {
      expect(getContentType({ contentStructureId })).toBe(expected);
    });

    it('should not tell content without a structure as news when the CMS has no news structure', () => {
      const newsStructureId = CONTENT_STRUCTURE_IDS.news;
      delete CONTENT_STRUCTURE_IDS.news;
      try {
        expect(getContentType({})).toBe('article');
      } finally {
        CONTENT_STRUCTURE_IDS.news = newsStructureId;
      }
    });
  });

  describe('getAcceptLanguageHeader', () => {
    it('should return the header object with the corrent language string for a valid LangCode', () => {
      const langs = ['fi', 'en', 'sv'] as LangCode[];
      const resourceLanguages = ['fi-FI', 'en-US', 'sv-SE'];
      langs.forEach((lang, i) => {
        expect(getAcceptLanguageHeader(lang)['Accept-Language']).toBe(resourceLanguages[i]);
      });
    });

    it('should default to finnish with invalid input', () => {
      const invalidLangs = [null, undefined, '', 0, false, NaN, {}] as any[];
      invalidLangs.forEach((lang) => {
        expect(getAcceptLanguageHeader(lang)['Accept-Language']).toBe('fi-FI');
      });
    });
  });

  describe('getContentSegments', () => {
    it('should return the content segments if they exist', () => {
      const htmlContent = '<p>test html content</p>';
      const item = createTestData('test title').addContent(htmlContent).get();
      const segments = getContentSegments(item);
      expect(segments).toEqual([{ type: 'html', html: htmlContent }]);
    });

    it('should return an empty array if the content segments do not exist', () => {
      const item = createTestData('test title').get();
      expect(getContentSegments(item)).toEqual([]);
    });

    it('should sanitize the content', () => {
      const item = createTestData('test title')
        .addContent('<p style="color: red">test html content</p><script>alert(1)</script>')
        .get();
      expect(getContentSegments(item)).toEqual([{ type: 'html', html: '<p>test html content</p>' }]);
    });

    it('should split youtube embeds into their own segments', () => {
      const item = createTestData('test title')
        .addContent(
          '<p>before</p><div class="embed-responsive" data-embed-id="https://www.youtube.com/embed/abc"></div><p>after</p>',
        )
        .get();
      expect(getContentSegments(item)).toEqual([
        { type: 'html', html: '<p>before</p>' },
        { type: 'youtube', src: 'https://www.youtube.com/embed/abc' },
        { type: 'html', html: '<p>after</p>' },
      ]);
    });
  });

  describe('getImage', () => {
    it('should return the image if it exists', () => {
      const image = 'test.jpg';
      const item = createTestData('test title').addImage(image).get();
      expect(getImage(item)?.contentUrl).toBe(`/test/path/${image}`);
    });

    it('should return undefined if the image does not exist', () => {
      const item = createTestData('test title').get();
      expect(getImage(item)).toBeUndefined();
    });
  });

  describe('getIngress', () => {
    it('should return the ingress if it exists', () => {
      const ingress = 'test ingress';
      const item = createTestData('test title').addIngress(ingress).get();
      expect(getIngress(item)).toBe(ingress);
    });

    it('should return an empty string if the ingress does not exist', () => {
      const item = createTestData('test title').get();
      expect(getIngress(item)).toBe('');
    });
  });

  describe('getLinks', () => {
    it('should return the links if they exist', () => {
      const linkText = 'test link text';
      const linkUrl = 'test link url';
      const item = createTestData('test title').addLink(linkText, linkUrl).get();
      expect(getLinks(item)).toEqual([{ text: linkText, url: linkUrl }]);
    });

    it('should return an empty array if the links do not exist', () => {
      const item = createTestData('test title').get();
      expect(getLinks(item)).toEqual([]);
    });

    it('should return an empty array if the links are missing text or url', () => {
      const item = createTestData('test title').addLink('test link text', undefined).get();
      expect(getLinks(item)).toEqual([]);
    });

    it('should return multiple links if they exist', () => {
      const item = createTestData('test title')
        .addLink('test link text 1', 'test link url 1')
        .addLink('test link text 2', 'test link url 2')
        .get();
      expect(getLinks(item)).toEqual([
        { text: 'test link text 1', url: 'test link url 1' },
        { text: 'test link text 2', url: 'test link url 2' },
      ]);
    });
  });

  describe('getDocuments', () => {
    it('should return the documents if they exist', () => {
      const document = 'test.pdf';
      const item = createTestData('test title').addDocument(document).get();
      expect(getDocuments(item)).toEqual([
        expect.objectContaining({ contentUrl: `/test/path/${document}`, title: document }),
      ]);
    });

    it('should return an empty array if the documents do not exist', () => {
      const item = createTestData('test title').get();
      expect(getDocuments(item)).toEqual([]);
    });

    it('shoud return multiple documents if they exist', () => {
      const item = createTestData('test title')
        .addDocument('test document 1.pdf')
        .addDocument('test document 2.pdf')
        .get();
      expect(getDocuments(item)).toEqual([
        expect.objectContaining({ contentUrl: '/test/path/test document 1.pdf', title: 'test document 1.pdf' }),
        expect.objectContaining({ contentUrl: '/test/path/test document 2.pdf', title: 'test document 2.pdf' }),
      ]);
    });
  });

  describe('getTitle', () => {
    it('should return the title', () => {
      const title = 'test title';
      const item = createTestData(title).get();
      expect(getTitle(item)).toBe(title);
    });
  });

  describe('getKeywords', () => {
    it('should return the keywords if they exist', () => {
      const keywords: Category[] = [
        { id: 1, name: 'test', type: 'TAG', name_i18n: { 'fi-FI': 'test', 'en-US': 'test', 'sv-SE': 'test' } },
        {
          id: 2,
          name: 'keywords',
          type: 'TAG',
          name_i18n: { 'fi-FI': 'keywords', 'en-US': 'keywords', 'sv-SE': 'keywords' },
        },
      ];
      const item = createTestData('test title', keywords).get();
      expect(getKeywords(item)).toEqual(keywords);
    });

    it('should return an empty array if the keywords do not exist', () => {
      const item = createTestData('test title').get();
      expect(getKeywords(item)).toEqual([]);
    });
  });
});
