import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { appendErrorLog } from '../storage/storage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    try {
      console.error('ErrorBoundary yakaladı:', error);
      console.error('Error stack:', error?.stack);
      console.error('Component stack:', errorInfo?.componentStack);
      
      this.setState({
        error,
        errorInfo,
      });

      const logPromise = appendErrorLog({
        message: `Uygulama hatası: ${error?.message || 'Bilinmeyen hata'}`,
        stack: `${error?.stack || 'Stack yok'}\n\nComponent Stack:\n${errorInfo?.componentStack || 'Component stack yok'}`,
        timestamp: new Date().toISOString(),
        source: 'ErrorBoundary',
      });

      logPromise.catch(err => {
        console.error('Hata log kaydedilemedi:', err);
      });

      setTimeout(() => {
        logPromise.catch(() => {});
      }, 1000);
    } catch (e) {
      console.error('ErrorBoundary componentDidCatch hatası:', e);
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.content}>
            <Text style={styles.title}>⚠️ Uygulama Hatası</Text>
            <Text style={styles.message}>
              {this.state.error?.message || 'Bilinmeyen bir hata oluştu'}
            </Text>
            
            {this.state.error?.stack && (
              <ScrollView style={styles.stackContainer} nestedScrollEnabled>
                <Text style={styles.stackLabel}>Hata Detayları:</Text>
                <Text style={styles.stack}>{this.state.error.stack}</Text>
              </ScrollView>
            )}

            {this.state.errorInfo?.componentStack && (
              <ScrollView style={styles.stackContainer} nestedScrollEnabled>
                <Text style={styles.stackLabel}>Component Stack:</Text>
                <Text style={styles.stack}>{this.state.errorInfo.componentStack}</Text>
              </ScrollView>
            )}

            <TouchableOpacity style={styles.button} onPress={this.handleReset}>
              <Text style={styles.buttonText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 600,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ef4444',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    color: '#0f172a',
    marginBottom: 16,
    lineHeight: 24,
  },
  stackContainer: {
    maxHeight: 200,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  stackLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  stack: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#475467',
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

